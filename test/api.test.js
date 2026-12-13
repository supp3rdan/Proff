// Teste de integração da API (banco em memória + IA simulada).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

process.env.DB_MEMORIA = '1';
process.env.LLM_MOCK = '1';
process.env.WORKER_SECRET = 'segredo-de-teste';

const { default: handler } = await import('../api/r.js');

let servidor;
let base;
before(async () => {
  servidor = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let rota = null;
    if (url.pathname.startsWith('/v1/')) rota = url.pathname.slice(4);
    if (url.pathname.startsWith('/a/')) rota = `publica/${url.pathname.slice(3)}`;
    url.searchParams.set('rota', rota);
    req.url = `/api/r?${url.searchParams}`;
    handler(req, res);
  });
  await new Promise((r) => servidor.listen(0, r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

async function chamar(metodo, rota, { token, corpo, cabecalhos = {} } = {}) {
  const r = await fetch(`${base}/v1/${rota}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...cabecalhos },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const texto = await r.text();
  let dados;
  try { dados = JSON.parse(texto); } catch { dados = texto; }
  return { status: r.status, dados };
}

const login = async (email) => (await chamar('POST', 'login-demo', { corpo: { email } })).dados.token;

async function esperarTarefa(token, tarefaId) {
  for (let i = 0; i < 100; i++) {
    const { dados } = await chamar('GET', `tarefas/${tarefaId}`, { token });
    if (['pronta', 'erro'].includes(dados.tarefa.status)) return dados.tarefa;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('tarefa não terminou');
}

test('fluxo completo, segurança entre professores e funções novas', async () => {
  const ana = await login('ana@escola.br');
  const bia = await login('bia@escola.br');

  // sem login
  assert.equal((await chamar('GET', 'aulas')).status, 401);
  assert.equal((await chamar('GET', 'aulas', { token: 'inventado' })).status, 401);

  // turma + aula
  const turma = (await chamar('POST', 'turmas', { token: ana, corpo: { nome: '1º A', serie: 1 } })).dados.turma;
  const criada = await chamar('POST', 'aulas', { token: ana, corpo: { serie: '1', assunto: 'Função afim', turma_id: turma.id, bimestre: 1 } });
  assert.equal(criada.status, 200);
  const aulaId = criada.dados.aula.id;
  assert.equal((await esperarTarefa(ana, criada.dados.tarefa.id)).status, 'pronta');

  // pré-requisito: interativa antes dos slides
  assert.equal((await chamar('POST', `aulas/${aulaId}/gerar`, { token: ana, corpo: { tipo: 'interativa' } })).status, 409);

  for (const tipo of ['slides', 'prova', 'interativa']) {
    const { dados } = await chamar('POST', `aulas/${aulaId}/gerar`, { token: ana, corpo: { tipo } });
    assert.equal((await esperarTarefa(ana, dados.tarefa.id)).status, 'pronta', tipo);
  }

  // Bia não vê nem mexe na aula da Ana
  assert.equal((await chamar('GET', `aulas/${aulaId}`, { token: bia })).status, 404);
  assert.equal((await chamar('PATCH', `aulas/${aulaId}`, { token: bia, corpo: { titulo: 'hack' } })).status, 404);
  assert.equal((await chamar('DELETE', `aulas/${aulaId}`, { token: bia })).status, 404);
  assert.equal((await chamar('POST', 'aulas', { token: bia, corpo: { serie: '1', assunto: 'x', turma_id: turma.id } })).status, 404);

  // editor: salva plano editado
  let aula = (await chamar('GET', `aulas/${aulaId}`, { token: ana })).dados.aula;
  const plano = { ...aula.estado.plano, titulo: 'Título editado' };
  const editada = await chamar('PATCH', `aulas/${aulaId}`, { token: ana, corpo: { plano } });
  assert.equal(editada.dados.aula.titulo, 'Título editado');
  assert.equal((await chamar('PATCH', `aulas/${aulaId}`, { token: ana, corpo: { revisao: aula.revisao, plano } })).status, 409);

  // refazer um slide e trocar uma questão
  const indice = aula.estado.slides.slides.findIndex((s) => s.tipo === 'conteudo');
  const slide = await chamar('POST', `aulas/${aulaId}/regerar-slide`, { token: ana, corpo: { indice, pedido: 'mais simples' } });
  assert.equal(slide.status, 200);
  assert.match(slide.dados.slide.titulo, /nova versão/);
  const questao = await chamar('POST', `aulas/${aulaId}/regerar-questao`, { token: ana, corpo: { numero: 1 } });
  assert.equal(questao.status, 200);
  assert.equal(questao.dados.questao.verificacao.confere, null);

  // versões A/B: mesmas questões, gabarito acompanha o embaralhamento
  const { versoes } = (await chamar('POST', `aulas/${aulaId}/versoes`, { token: ana })).dados;
  assert.equal(versoes.A.length, versoes.B.length);
  for (const q of versoes.B.filter((x) => x.tipo === 'multipla')) {
    const original = versoes.A.find((x) => x.original === q.original);
    const textoCertoA = original.alternativas['ABCDE'.indexOf(original.resposta)];
    const textoCertoB = q.alternativas['ABCDE'.indexOf(q.resposta)];
    assert.equal(textoCertoB, textoCertoA);
  }

  // banco de questões: a prova entrou no banco; adiciona numa outra aula
  const banco = (await chamar('GET', 'questoes?serie=1', { token: ana })).dados.questoes;
  assert.ok(banco.length >= 6);
  assert.equal((await chamar('GET', 'questoes', { token: bia })).dados.questoes.length, 0);
  const outra = (await chamar('POST', 'aulas', { token: ana, corpo: { serie: '1', assunto: 'Revisão' } })).dados;
  await esperarTarefa(ana, outra.tarefa.id);
  const doBanco = await chamar('POST', `aulas/${outra.aula.id}/questoes-do-banco`, { token: ana, corpo: { ids: banco.slice(0, 2).map((q) => q.id) } });
  assert.equal(doBanco.dados.prova.questoes.length, 2);

  // avaliação 👍 vira referência para o próximo plano do mesmo assunto
  assert.equal((await chamar('POST', `aulas/${aulaId}/avaliar`, { token: ana, corpo: { parte: 'plano', nota: 1 } })).status, 200);
  const terceira = (await chamar('POST', 'aulas', { token: bia, corpo: { serie: '1', assunto: 'Função afim e gráficos' } })).dados;
  const tarefaRef = await esperarTarefa(bia, terceira.tarefa.id);
  assert.doesNotMatch(tarefaRef.etapas.find((e) => e.id === 'plano').detalhe, /referência/);

  // link público + resultados dos alunos
  const pub = await chamar('POST', `aulas/${aulaId}/publicar`, { token: ana, corpo: { publica: true } });
  const slug = pub.dados.aula.slug;
  assert.ok(slug);
  const pagina = await fetch(`${base}/a/${slug}`);
  assert.equal(pagina.status, 200);
  const html = await pagina.text();
  assert.match(html, /proff-dados/);
  assert.match(html, /\/v1\/publica\/.+\/resultado/);
  const jogos = pub.dados.aula.estado.interativa.jogos;
  const respostas = {};
  jogos.quiz.forEach((q, i) => { respostas[`quiz:${i}`] = i === 1 ? (q.correta + 1) % q.alternativas.length : q.correta; });
  jogos.verdadeiro_falso.forEach((q, i) => { respostas[`vf:${i}`] = i === 2 ? !q.verdadeiro : q.verdadeiro; });
  jogos.desafios.forEach((q, i) => { respostas[`desafio:${i}`] = q.resposta; });
  jogos.pares.forEach((q, i) => { respostas[`par:${i}`] = i; });
  const { versaoJogos } = await import('../lib/resultados.js');
  const corpo = { apelido: 'Joana <b>', tentativa: crypto.randomUUID(), versao: versaoJogos(jogos), respostas };
  const enviar = (dados) => chamar('POST', `publica/${slug}/resultado`, { corpo: dados });
  assert.equal((await enviar({ ...corpo, acertos: 10 })).status, 400);
  assert.equal((await enviar({ ...corpo, versao: 'anterior' })).status, 409);
  assert.deepEqual((await Promise.all([enviar(corpo), enviar(corpo)])).map((r) => r.status), [200, 200]);
  const res = (await chamar('GET', `aulas/${aulaId}/resultados`, { token: ana })).dados;
  assert.equal(res.envios, 1);
  assert.equal(res.alunos[0].apelido, 'Joana b');
  assert.deepEqual(res.mais_errados.map((m) => m.item).sort(), ['quiz:1', 'vf:2']);
  const painel = (await chamar('GET', `turmas/${turma.id}/painel`, { token: ana })).dados;
  assert.equal(painel.aulas[0].resumo.envios, 1);
  assert.equal((await chamar('GET', `turmas/${turma.id}/painel`, { token: bia })).status, 404);

  // despublicar: link deixa de funcionar
  await chamar('POST', `aulas/${aulaId}/publicar`, { token: ana, corpo: { publica: false } });
  assert.equal((await fetch(`${base}/a/${slug}`)).status, 404);

  // comunidade: compartilhar, curtir e usar
  await chamar('POST', `aulas/${aulaId}/publicar`, { token: ana, corpo: { comunidade: true } });
  const lista = (await chamar('GET', 'comunidade', { token: bia })).dados.aulas;
  assert.equal(lista.length, 1);
  assert.equal(lista[0].minha, false);
  assert.equal((await chamar('POST', `comunidade/${aulaId}/curtir`, { token: bia })).dados.curtida, true);
  const usada = (await chamar('POST', `comunidade/${aulaId}/usar`, { token: bia })).dados.aula;
  assert.equal(usada.origem_id, null);
  for (const campo of ['turma_id', 'professor_id', 'observacoes', 'estado', 'slug', 'origem_id']) assert.ok(!(campo in lista[0]));
  assert.equal((await chamar('GET', `aulas/${usada.id}`, { token: bia })).dados.aula.estado.slides.slides.length > 0, true);

  // versão de outro nível: novo plano
  const versao = (await chamar('POST', `aulas/${aulaId}/duplicar`, { token: ana, corpo: { nivel: 'inclusao' } })).dados;
  assert.equal(versao.aula.nivel, 'inclusao');
  assert.equal((await esperarTarefa(ana, versao.tarefa.id)).status, 'pronta');

  // bimestre
  const seq = (await chamar('POST', 'sequencias', { token: ana, corpo: { serie: 1, bimestre: 1, conteudos: 'Funções', quantidade: 4, turma_id: turma.id } })).dados;
  assert.equal((await esperarTarefa(ana, seq.tarefa.id)).status, 'pronta');
  const s = (await chamar('GET', `sequencias/${seq.sequencia.id}`, { token: ana })).dados.sequencia;
  assert.equal(s.itens.length, 4);
  // planejamento detalhado: só códigos BNCC da lista oficial, competências válidas
  const pl = s.detalhes.planejamento;
  assert.deepEqual(pl.habilidades.map((h) => h.codigo), ['EM13MAT302', 'EM13MAT401', 'EM13MAT501']);
  assert.deepEqual(pl.competencias_gerais, [1, 2, 4, 7]);
  assert.deepEqual(pl.competencias_especificas, [3, 4, 5]);
  assert.ok(pl.objetivos.length >= 6 && pl.conteudos.length === 2);
  // cabeçalho do documento .docx
  const cab = (await chamar('PATCH', `sequencias/${s.id}`, { token: ana, corpo: { professor: 'Ana Souza', escola: 'E. E. Teste', turma: '1º A' } })).dados.sequencia;
  assert.equal(cab.detalhes.cabecalho.professor, 'Ana Souza');
  assert.ok(cab.detalhes.planejamento, 'salvar o cabeçalho não apaga o planejamento');
  assert.equal((await chamar('PATCH', `sequencias/${s.id}`, { token: bia, corpo: { professor: 'X' } })).status, 404);
  // refazer só o planejamento (sem refazer a lista de aulas)
  const refazer = (await chamar('POST', `sequencias/${s.id}/detalhar`, { token: ana })).dados;
  assert.deepEqual(refazer.tarefa.etapas.map((e) => e.id), ['planejamento']);
  assert.equal((await esperarTarefa(ana, refazer.tarefa.id)).status, 'pronta');
  const daSequencia = (await chamar('POST', 'aulas', { token: ana, corpo: { serie: '1', assunto: s.itens[1].assunto, sequencia_id: s.id, ordem: 2 } })).dados;
  const s2 = (await chamar('GET', `sequencias/${s.id}`, { token: ana })).dados.sequencia;
  assert.equal(s2.itens[1].aula_id, daSequencia.aula.id);

  // worker exige o segredo interno
  assert.equal((await chamar('POST', 'worker', { corpo: { tarefa: seq.tarefa.id } })).status, 401);
  assert.equal((await chamar('POST', 'worker', { corpo: { tarefa: seq.tarefa.id }, cabecalhos: { 'x-worker-secret': 'segredo-de-teste' } })).status, 202);

  // entradas inválidas
  assert.equal((await chamar('GET', 'aulas/nao-e-uuid', { token: ana })).status, 400);
  assert.equal((await chamar('POST', 'aulas', { token: ana, corpo: { serie: '5', assunto: 'x' } })).status, 400);
  assert.equal((await chamar('POST', 'aulas', { token: ana, corpo: { serie: '1', assunto: 'x'.repeat(151) } })).status, 400);
  assert.equal((await chamar('POST', 'aulas', { token: ana, corpo: { serie: '1', assunto: 'x', turma_id: 'nao-e-uuid' } })).status, 400);
  assert.equal((await chamar('POST', 'turmas', { token: ana, corpo: { nome: '5º A', serie: 5 } })).status, 400);
  assert.equal((await chamar('GET', 'rota/inexistente', { token: ana })).status, 404);

  // excluir
  assert.equal((await chamar('DELETE', `aulas/${aulaId}`, { token: ana })).status, 200);
  assert.equal((await chamar('GET', `aulas/${aulaId}`, { token: ana })).status, 404);
});

test('História do 7º ano: catálogo, BNCC oficial e plano no demo', async () => {
  const caio = await login('caio@escola.br');
  const dani = await login('dani@escola.br');

  // habilidades oficiais da matéria na série (rota pública)
  const bncc = (await chamar('GET', 'bncc?materia=historia&serie=7')).dados;
  assert.equal(bncc.habilidades.length, 17);
  assert.ok(bncc.habilidades.every((h) => /^EF07HI\d{2}$/.test(h.codigo) && h.texto));
  assert.match(bncc.fonte.url, /basenacionalcomum\.mec\.gov\.br/);
  assert.equal((await chamar('GET', 'bncc?materia=fisica&serie=7')).dados.habilidades.length, 0);
  assert.equal((await chamar('GET', 'bncc?materia=inventada&serie=7')).status, 400);
  assert.equal((await chamar('GET', 'bncc?serie=1')).dados.habilidades.length, 43, 'sem matéria: Matemática');

  // turma do Fundamental 2
  const turma = (await chamar('POST', 'turmas', { token: caio, corpo: { nome: '7º B', etapa: 'fundamental', serie: 7, materias: ['historia'] } })).dados.turma;
  assert.equal(turma.etapa, 'fundamental');
  assert.deepEqual(turma.materias, ['historia']);
  assert.equal((await chamar('POST', 'turmas', { token: caio, corpo: { nome: 'X', serie: 7, materias: ['fisica'] } })).status, 400);

  // regras do catálogo
  const invalida = (corpo) => chamar('POST', 'aulas', { token: caio, corpo: { assunto: 'x', ...corpo } });
  assert.equal((await invalida({ etapa: 'medio', serie: '7', materia: 'historia' })).status, 400);
  assert.equal((await invalida({ serie: '7', materia: 'fisica' })).status, 400);
  assert.equal((await invalida({ serie: '7', materia: 'historia', habilidades: ['EM13CHS101'] })).status, 400);
  assert.equal((await invalida({ serie: '7', materia: 'historia', habilidades: ['EF07HI01', 'EF07HI02', 'EF07HI03', 'EF07HI04'] })).status, 400);

  // aula de História: plano pronto, BNCC só da lista oficial do 7º ano, escolhida pelo professor primeiro
  const criada = (await chamar('POST', 'aulas', { token: caio, corpo: {
    etapa: 'fundamental', serie: '7', materia: 'historia', habilidades: ['EF07HI06'], assunto: 'Grandes navegações', turma_id: turma.id, bimestre: 2,
  } })).dados;
  assert.equal(criada.aula.materia, 'historia');
  assert.equal(criada.aula.etapa, 'fundamental');
  assert.equal((await esperarTarefa(caio, criada.tarefa.id)).status, 'pronta');
  const aula = (await chamar('GET', `aulas/${criada.aula.id}`, { token: caio })).dados.aula;
  const plano = aula.estado.plano;
  assert.equal(plano.titulo, 'Grandes navegações: rotas, encontros e conflitos');
  assert.deepEqual(plano.habilidades_bncc.map((h) => h.codigo), ['EF07HI06', 'EF07HI02']);
  assert.equal(plano.habilidades_bncc[0].descricao, 'Comparar as navegações no Atlântico e no Pacífico entre os séculos XIV e XVI.');
  assert.deepEqual(plano.etapas.map((e) => e.nome), ['Problematização', 'Contextualização', 'Análise de fontes históricas', 'Atividade e debate', 'Fechamento']);
  assert.ok(aula.estado.visao.fontes.length > 0);

  // gerar o plano de novo continua permitido
  const denovo = (await chamar('POST', `aulas/${aula.id}/gerar`, { token: caio, corpo: { tipo: 'plano' } })).dados;
  assert.equal((await esperarTarefa(caio, denovo.tarefa.id)).status, 'pronta');

  // outra matéria (genérico): códigos só da lista oficial da série, código inventado descartado
  const lp = (await chamar('POST', 'aulas', { token: caio, corpo: { etapa: 'fundamental', serie: '8', materia: 'lingua_portuguesa', assunto: 'Notícia e reportagem' } })).dados;
  assert.equal((await esperarTarefa(caio, lp.tarefa.id)).status, 'pronta');
  const planoLp = (await chamar('GET', `aulas/${lp.aula.id}`, { token: caio })).dados.aula.estado.plano;
  assert.ok(planoLp.habilidades_bncc.length > 0);
  assert.ok(planoLp.habilidades_bncc.every((h) => /^EF(08|89|69)LP\d{2}$/.test(h.codigo)), JSON.stringify(planoLp.habilidades_bncc));
  assert.deepEqual(planoLp.etapas.map((e) => e.nome), ['Leitura do texto-base', 'Compreensão e interpretação', 'Análise linguística', 'Produção', 'Fechamento']);

  // filtros por matéria
  assert.deepEqual((await chamar('GET', 'aulas?materia=historia', { token: caio })).dados.aulas.map((a) => a.id), [aula.id]);
  assert.equal((await chamar('GET', 'aulas?materia=matematica', { token: caio })).dados.aulas.length, 0);

  // duplicar e usar da comunidade mantêm a matéria
  const copia = (await chamar('POST', `aulas/${aula.id}/duplicar`, { token: caio, corpo: {} })).dados.aula;
  assert.equal(copia.materia, 'historia');
  assert.deepEqual(copia.habilidades, ['EF07HI06']);
  await chamar('POST', `aulas/${aula.id}/publicar`, { token: caio, corpo: { comunidade: true } });
  assert.equal((await chamar('GET', 'comunidade?materia=historia', { token: dani })).dados.aulas.length, 1);
  assert.equal((await chamar('GET', 'comunidade?materia=geografia', { token: dani })).dados.aulas.length, 0);
  const usada = (await chamar('POST', `comunidade/${aula.id}/usar`, { token: dani })).dados.aula;
  assert.equal(usada.materia, 'historia');
  assert.equal(usada.etapa, 'fundamental');

  // outro professor não vê nem altera
  assert.equal((await chamar('GET', `aulas/${aula.id}`, { token: dani })).status, 404);
  assert.equal((await chamar('POST', `aulas/${aula.id}/gerar`, { token: dani, corpo: { tipo: 'plano' } })).status, 404);

  // bimestre de História: planejamento com habilidades oficiais do 7º ano
  const seq = (await chamar('POST', 'sequencias', { token: caio, corpo: { turma_id: turma.id, materia: 'historia', bimestre: 2, conteudos: 'Grandes navegações; Renascimento; Reformas religiosas', quantidade: 6 } })).dados;
  assert.equal(seq.sequencia.serie, 7);
  assert.equal(seq.sequencia.materia, 'historia');
  assert.equal((await esperarTarefa(caio, seq.tarefa.id)).status, 'pronta');
  const s = (await chamar('GET', `sequencias/${seq.sequencia.id}`, { token: caio })).dados.sequencia;
  assert.ok(s.detalhes.planejamento.habilidades.length > 0);
  assert.ok(s.detalhes.planejamento.habilidades.every((h) => /^EF07HI\d{2}$/.test(h.codigo)));
  assert.deepEqual(s.detalhes.planejamento.competencias_especificas, [], 'no Fundamental as habilidades não são numeradas por competência');
});

test('Fundamental 2 completo: slides, prova com conferência, interativa e gabarito de cada matéria no demo', async () => {
  const eva = await login('eva@escola.br');
  for (const [materia, serie, assunto] of [['ciencias', '8', 'Densidade e flutuação'], ['lingua_portuguesa', '7', 'Crônica'], ['historia', '7', 'Grandes navegações'], ['geografia', '6', 'Mapas e escala'], ['lingua_inglesa', '7', 'Simple present'], ['arte', '8', 'Cores'], ['educacao_fisica', '6', 'Handebol'],
    ['fisica', '1', 'Velocidade média'], ['quimica', '1', 'Balanceamento de equações'], ['biologia', '1', 'Células'], ['filosofia', '1', 'Sócrates'], ['sociologia', '2', 'Socialização e cultura'], ['redacao', '3', 'Texto dissertativo-argumentativo']]) {
    const etapa = Number(serie) >= 6 ? 'fundamental' : 'medio';
    const criada = (await chamar('POST', 'aulas', { token: eva, corpo: { etapa, serie, materia, assunto } })).dados;
    assert.equal((await esperarTarefa(eva, criada.tarefa.id)).status, 'pronta', `${materia}: plano`);
    const gerar = async (tipo) => {
      const r = await chamar('POST', `aulas/${criada.aula.id}/gerar`, { token: eva, corpo: { tipo } });
      assert.equal(r.status, 200, `${materia}/${tipo}: ${JSON.stringify(r.dados)}`);
      const tarefa = await esperarTarefa(eva, r.dados.tarefa.id);
      assert.equal(tarefa.status, 'pronta', `${materia}/${tipo}: ${JSON.stringify(tarefa.etapas?.filter((e) => e.situacao === 'erro'))}`);
      return tarefa;
    };

    // slides: 4 partes (sem "Fórmulas"), divisores com o nome da parte da matéria
    await gerar('slides');
    let aula = (await chamar('GET', `aulas/${criada.aula.id}`, { token: eva })).dados.aula;
    const divisores = aula.estado.slides.slides.filter((s) => s.tipo === 'secao');
    const comFormulas = ['fisica', 'quimica'].includes(materia);
    assert.equal(divisores.length, comFormulas ? 5 : 4, materia);
    assert.equal(divisores.some((d) => d.secao === 'formulas'), comFormulas);
    assert.ok(aula.estado.slides.slides.every((s) => ['capa', 'secao', 'resumo'].includes(s.tipo) || s.secaoTitulo), 'slides com o nome da parte');

    // prova: segunda resolução diverge na questão 3 e o validador da matéria roda
    await gerar('prova');
    aula = (await chamar('GET', `aulas/${criada.aula.id}`, { token: eva })).dados.aula;
    const { prova, verificacao } = aula.estado;
    assert.equal(prova.questoes.length, materia === 'redacao' ? 5 : 6);
    assert.equal(verificacao.concluida, true);
    assert.ok(verificacao.revisar.includes(3), `${materia}: questão 3 diverge`);
    assert.notEqual(verificacao.validador, 'SymPy');
    assert.ok(prova.questoes.every((q) => Array.isArray(q.verificacao.alertas)), 'alertas do validador em toda questão');
    assert.match(prova.instrucoes, materia === 'redacao' ? /8 a 30 linhas/ : /justifique/);
    if (materia === 'redacao') {
      const proposta = prova.questoes.find((q) => q.proposta);
      assert.match(proposta.resposta, /rubrica do ENEM/);
      assert.equal(proposta.resolucao.length, 7);
      assert.equal(aula.estado.verificacao.metodo, 'ia');
      assert.ok(!verificacao.revisar.includes(proposta.numero), 'a proposta é corrigida pela rubrica, não pela 2ª resolução');
    }

    // interativa: sem visualizações de Matemática, sem desafios numéricos de Língua Portuguesa
    const interativa = await gerar('interativa');
    assert.ok(!interativa.etapas.some((e) => e.id === 'visualizacoes'), 'sem gráficos de Matemática');
    aula = (await chamar('GET', `aulas/${criada.aula.id}`, { token: eva })).dados.aula;
    assert.equal(Object.keys(aula.estado.interativa.secoes).length, comFormulas ? 5 : 4);
    assert.ok(aula.estado.interativa.jogos.quiz.length >= 3);
  }

  // Ciências: 36 km/h = 10 m/s e 3 g/cm³ = 3000 kg/m³ são resolvidos por código (sem pedir a opinião da IA)
  const lista = (await chamar('GET', 'aulas?materia=ciencias', { token: eva })).dados.aulas;
  const aula = (await chamar('GET', `aulas/${lista[0].id}`, { token: eva })).dados.aula;
  assert.equal(aula.estado.verificacao.metodo, 'unidades+ia');
  const [q5, q6] = aula.estado.prova.questoes.slice(4);
  assert.equal(q5.verificacao.confere, true);
  assert.equal(q6.verificacao.confere, true);

  // Matemática continua com SymPy e sem validadores de outra matéria
  const ana = await login('ana2@escola.br');
  const mat = (await chamar('POST', 'aulas', { token: ana, corpo: { serie: '1', assunto: 'Função afim' } })).dados;
  await esperarTarefa(ana, mat.tarefa.id);
  const r = await chamar('POST', `aulas/${mat.aula.id}/gerar`, { token: ana, corpo: { tipo: 'prova' } });
  await esperarTarefa(ana, r.dados.tarefa.id);
  const matAula = (await chamar('GET', `aulas/${mat.aula.id}`, { token: ana })).dados.aula;
  assert.ok(matAula.estado.prova.questoes.every((q) => !q.verificacao.alertas), 'Matemática não usa o validador das outras matérias');
});

test('facilitadores: correção em lote, painel por habilidade, pedidos restantes e adaptar para outra série', async () => {
  const gil = await login('gil@escola.br');
  const uso0 = (await chamar('GET', 'uso', { token: gil })).dados;
  assert.equal(uso0.limite, 400);
  assert.match(uso0.dia, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal((await chamar('GET', 'uso')).status, 401);

  const turma = (await chamar('POST', 'turmas', { token: gil, corpo: { nome: '7º C', etapa: 'fundamental', serie: 7, materias: ['historia'] } })).dados.turma;
  const criada = (await chamar('POST', 'aulas', { token: gil, corpo: { etapa: 'fundamental', serie: '7', materia: 'historia', habilidades: ['EF07HI06'], assunto: 'Grandes navegações', turma_id: turma.id } })).dados;
  await esperarTarefa(gil, criada.tarefa.id);
  const id = criada.aula.id;
  // sem prova: 409
  assert.equal((await chamar('POST', `aulas/${id}/correcao`, { token: gil, corpo: { texto: 'Ana: A' } })).status, 409);
  const r = await chamar('POST', `aulas/${id}/gerar`, { token: gil, corpo: { tipo: 'prova' } });
  await esperarTarefa(gil, r.dados.tarefa.id);
  const uso1 = (await chamar('GET', 'uso', { token: gil })).dados;
  assert.ok(uso1.usadas > uso0.usadas && uso1.restantes === uso1.limite - uso1.usadas, 'cada pedido à IA conta');

  let aula = (await chamar('GET', `aulas/${id}`, { token: gil })).dados.aula;
  const codigos = aula.estado.plano.habilidades_bncc.map((h) => h.codigo);
  assert.ok(aula.estado.prova.questoes.every((q) => !q.habilidade || codigos.includes(q.habilidade)), 'habilidade da questão vem do plano');
  const gabarito = aula.estado.prova.questoes.filter((q) => q.tipo === 'multipla').map((q) => q.resposta);
  assert.equal(gabarito.length, 4);

  // validação (Zod) e linhas ruins
  assert.equal((await chamar('POST', `aulas/${id}/correcao`, { token: gil, corpo: { texto: 5 } })).status, 400);
  assert.equal((await chamar('POST', `aulas/${id}/correcao`, { token: gil, corpo: { texto: 'nada aqui' } })).status, 400);
  const corr = (await chamar('POST', `aulas/${id}/correcao`, { token: gil, corpo: { texto: `Ana: ${gabarito.join(' ')}\nBia: E E E E\nCaio: AB` } })).dados;
  assert.equal(corr.correcao.alunos.length, 2);
  assert.equal(corr.erros.length, 1);
  assert.equal(corr.resumo.media, 0.5);
  assert.deepEqual(corr.resumo.grupoReforco, ['Bia']);
  assert.ok(corr.resumo.porHabilidade.some((h) => codigos.includes(h.codigo)));
  // outro professor não corrige a aula de Gil
  const hel = await login('hel@escola.br');
  assert.equal((await chamar('POST', `aulas/${id}/correcao`, { token: hel, corpo: { texto: 'Ana: A A A A' } })).status, 404);

  await chamar('POST', `aulas/${id}/publicar`, { token: gil, corpo: { comunidade: true } });
  const compartilhada = (await chamar('POST', `comunidade/${id}/usar`, { token: hel })).dados.aula;
  const clone = (await chamar('POST', `aulas/${id}/duplicar`, { token: gil })).dados.aula;
  for (const copia of [compartilhada, clone]) {
    assert.ok(copia.estado.prova);
    assert.ok(!copia.estado.correcao);
  }
  assert.equal(compartilhada.observacoes, '');
  assert.equal((await chamar('GET', `aulas/${id}`, { token: gil })).dados.aula.estado.correcao.alunos.length, 2);

  // painel da turma por habilidade
  const painel = (await chamar('GET', `turmas/${turma.id}/painel`, { token: gil })).dados;
  assert.ok(painel.habilidades.length >= 1 && painel.habilidades.every((h) => codigos.includes(h.codigo)));

  // nova versão B: a correção antiga é apagada (as letras da B mudam)
  await chamar('POST', `aulas/${id}/versoes`, { token: gil });
  aula = (await chamar('GET', `aulas/${id}`, { token: gil })).dados.aula;
  assert.equal(aula.estado.correcao, null);

  // adaptar para outra série: habilidade do 7º ano sai, novo plano é gerado, turma muda
  const adaptada = (await chamar('POST', `aulas/${id}/duplicar`, { token: gil, corpo: { serie: '8', turma_id: null } })).dados;
  assert.equal(Number(adaptada.aula.serie), 8);
  assert.deepEqual(adaptada.aula.habilidades, []);
  assert.equal(adaptada.aula.turma_id, null);
  assert.ok(adaptada.tarefa, 'outra série gera um novo plano');
  assert.equal((await chamar('POST', `aulas/${id}/duplicar`, { token: gil, corpo: { serie: '5' } })).status, 400, 'série inexistente');
  const medio = (await chamar('POST', `aulas/${id}/duplicar`, { token: gil, corpo: { serie: '2' } })).dados.aula;
  assert.equal(medio.etapa, 'medio', 'História do 7º ano adaptada para a 2ª série do Ensino Médio');
});

test('planejamento anual e bimestral convivem: ano em 4 bimestres, detalhar um bimestre e .docx', async () => {
  const ivo = await login('ivo@escola.br');
  // validação
  assert.equal((await chamar('POST', 'sequencias', { token: ivo, corpo: { serie: 7, materia: 'historia', abrangencia: 'semestre', conteudos: 'abc' } })).status, 400);
  const criada = (await chamar('POST', 'sequencias', { token: ivo, corpo: {
    etapa: 'fundamental', serie: 7, materia: 'historia', abrangencia: 'anual', bimestre: 3, quantidade: 5,
    conteudos: 'Mundo moderno; Grandes navegações; Renascimento; Reformas religiosas; Conquista da América; Colonização portuguesa; Escravidão africana; Mineração',
  } })).dados;
  assert.equal(criada.sequencia.bimestre, null, 'o anual não tem bimestre próprio');
  assert.deepEqual(criada.tarefa.etapas.map((e) => e.id), ['planejamento-anual']);
  assert.equal((await esperarTarefa(ivo, criada.tarefa.id)).status, 'pronta');
  const anual = (await chamar('GET', `sequencias/${criada.sequencia.id}`, { token: ivo })).dados.sequencia;
  const p = anual.detalhes.planejamento_anual;
  assert.equal(anual.detalhes.abrangencia, 'anual');
  assert.equal(p.bimestres.length, 4);
  const codigos = p.bimestres.flatMap((b) => b.habilidades.map((h) => h.codigo));
  assert.equal(new Set(codigos).size, codigos.length, 'nenhuma habilidade repetida entre bimestres');
  assert.ok(codigos.length > 0 && codigos.every((c) => /^EF07HI\d{2}$/.test(c)), 'só a BNCC de História do 7º ano');
  assert.equal(p.cobertura.total, 17);
  assert.deepEqual(anual.itens, []);

  // refazer o anual continua permitido sem lista de aulas
  const refeito = (await chamar('POST', `sequencias/${anual.id}/detalhar`, { token: ivo })).dados;
  assert.equal((await esperarTarefa(ivo, refeito.tarefa.id)).status, 'pronta');

  // detalhar o 2º bimestre: vira uma sequência bimestral comum, com as habilidades do ano em primeiro
  assert.equal((await chamar('POST', `sequencias/${anual.id}/bimestre`, { token: ivo, corpo: { bimestre: 9 } })).status, 400);
  const b2 = (await chamar('POST', `sequencias/${anual.id}/bimestre`, { token: ivo, corpo: { bimestre: 2 } })).dados;
  assert.equal(b2.sequencia.bimestre, 2);
  assert.equal(b2.sequencia.detalhes.origem_anual, anual.id);
  assert.equal((await esperarTarefa(ivo, b2.tarefa.id)).status, 'pronta');
  const bimestral = (await chamar('GET', `sequencias/${b2.sequencia.id}`, { token: ivo })).dados.sequencia;
  assert.ok(bimestral.itens.length > 0, 'sequência de aulas do bimestre');
  assert.ok(bimestral.detalhes.planejamento.habilidades.length > 0);
  assert.match(bimestral.conteudos, new RegExp(p.bimestres[1].conteudos[0].tema));
  // pedir o mesmo bimestre de novo abre o que já existe
  const deNovo = (await chamar('POST', `sequencias/${anual.id}/bimestre`, { token: ivo, corpo: { bimestre: 2 } })).dados;
  assert.equal(deNovo.existente, true);
  assert.equal(deNovo.sequencia.id, b2.sequencia.id);
  // bimestre a partir de uma sequência bimestral: 409
  assert.equal((await chamar('POST', `sequencias/${b2.sequencia.id}/bimestre`, { token: ivo, corpo: { bimestre: 1 } })).status, 409);
  // outro professor não vê
  const jao = await login('jao@escola.br');
  assert.equal((await chamar('POST', `sequencias/${anual.id}/bimestre`, { token: jao, corpo: { bimestre: 1 } })).status, 404);
  // a lista mostra os dois
  const lista = (await chamar('GET', 'sequencias', { token: ivo })).dados.sequencias;
  assert.deepEqual(lista.map((s) => s.detalhes?.abrangencia === 'anual').sort(), [false, true]);
});

test('GET bncc?assunto=: relação com a BNCC da série e onde mais o assunto aparece', async () => {
  const { dados: fora } = await chamar('GET', `bncc?materia=historia&serie=6&assunto=${encodeURIComponent('Revolução Francesa')}`);
  assert.equal(fora.relacao.avisar, true);
  assert.equal(fora.relacao.pontos, 0);
  assert.ok(fora.relacao.outrasSeries.every((s) => [7, 8, 9].includes(s)), 'outras séries do Fundamental');
  assert.equal(fora.habilidades, undefined, 'com assunto, não manda a lista inteira');
  const { dados: dentro } = await chamar('GET', `bncc?materia=historia&serie=7&assunto=${encodeURIComponent('Grandes navegações')}`);
  assert.equal(dentro.relacao.avisar, false);
  assert.ok(dentro.relacao.codigos.includes('EF07HI06'));
  const { dados: medio } = await chamar('GET', `bncc?materia=fisica&serie=2&assunto=${encodeURIComponent('Hidrostática')}`);
  assert.equal(medio.relacao.avisar, false, 'Ensino Médio: sem aviso');
  assert.equal((await chamar('GET', `bncc?materia=historia&serie=7&assunto=${'x'.repeat(151)}`)).status, 400, 'Zod: assunto longo');
  const semAssunto = (await chamar('GET', 'bncc?materia=historia&serie=7')).dados;
  assert.equal(semAssunto.habilidades.length, 17, 'sem assunto: a lista como antes');
});

test('slides fora de Matemática passam pela revisão de fatos e anacronismos (etapa opcional); Matemática não', async () => {
  const lia = await login('lia@escola.br');
  const h = (await chamar('POST', 'aulas', { token: lia, corpo: { etapa: 'medio', serie: '2', materia: 'historia', assunto: 'Transição do feudalismo ao capitalismo' } })).dados;
  await esperarTarefa(lia, h.tarefa.id);
  const r = (await chamar('POST', `aulas/${h.aula.id}/gerar`, { token: lia, corpo: { tipo: 'slides' } })).dados;
  assert.ok(r.tarefa.etapas.some((e) => e.id === 'revisao-factual' && e.opcional), 'etapa de revisão presente e opcional');
  const pronta = await esperarTarefa(lia, r.tarefa.id);
  assert.equal(pronta.status, 'pronta');
  assert.equal(pronta.etapas.at(-1).id, 'revisao-factual');
  assert.equal(pronta.etapas.at(-1).situacao, 'pronto');
  const m = (await chamar('POST', 'aulas', { token: lia, corpo: { serie: '1', assunto: 'Função afim' } })).dados;
  await esperarTarefa(lia, m.tarefa.id);
  const rm = (await chamar('POST', `aulas/${m.aula.id}/gerar`, { token: lia, corpo: { tipo: 'slides' } })).dados;
  assert.ok(!rm.tarefa.etapas.some((e) => e.id === 'revisao-factual'), 'Matemática: sem a etapa');
  await esperarTarefa(lia, rm.tarefa.id);
});

test('GET turmas conta as aulas por turma sem listar as aulas', async () => {
  const mel = await login('mel@escola.br');
  const t1 = (await chamar('POST', 'turmas', { token: mel, corpo: { nome: '8º A', etapa: 'fundamental', serie: 8 } })).dados.turma;
  const t2 = (await chamar('POST', 'turmas', { token: mel, corpo: { nome: '8º B', etapa: 'fundamental', serie: 8 } })).dados.turma;
  for (const turma of [t1.id, t1.id, null]) {
    const r = (await chamar('POST', 'aulas', { token: mel, corpo: { etapa: 'fundamental', serie: '8', materia: 'ciencias', assunto: 'Energia', turma_id: turma } })).dados;
    await esperarTarefa(mel, r.tarefa.id);
  }
  const { turmas } = (await chamar('GET', 'turmas', { token: mel })).dados;
  assert.deepEqual(turmas.map((t) => [t.nome, t.aulas]).sort(), [['8º A', 2], ['8º B', 0]]);
  const lista = (await chamar('GET', 'aulas', { token: mel })).dados.aulas;
  assert.ok(lista.every((a) => a.tem.plano && a.estado === undefined), 'lista com selos e sem o estado');
  assert.ok(!t2.aulas);
});

test('editar plano: habilidades da BNCC só da lista oficial da série, com o texto oficial', async () => {
  const nei = await login('nei@escola.br');
  const r = (await chamar('POST', 'aulas', { token: nei, corpo: { etapa: 'fundamental', serie: '7', materia: 'historia', habilidades: ['EF07HI06'], assunto: 'Grandes navegações' } })).dados;
  await esperarTarefa(nei, r.tarefa.id);
  const aula = (await chamar('GET', `aulas/${r.aula.id}`, { token: nei })).dados.aula;
  const plano = { ...aula.estado.plano, habilidades_bncc: [{ codigo: 'EF07HI02' }, { codigo: 'ef07hi03' }, { codigo: 'EF00XX00' }, { codigo: 'EF08HI01' }, { codigo: 'EF07HI04' }, { codigo: 'EF07HI05' }] };
  const salva = (await chamar('PATCH', `aulas/${r.aula.id}`, { token: nei, corpo: { plano } })).dados.aula;
  const codigos = salva.estado.plano.habilidades_bncc.map((h) => h.codigo);
  assert.deepEqual(codigos, ['EF07HI02', 'EF07HI03', 'EF07HI04'], 'inventada e de outra série saem; até 3');
  assert.match(salva.estado.plano.habilidades_bncc[0].descricao, /^Identificar conexões e interações/, 'texto oficial da EF07HI02');
  assert.deepEqual(salva.habilidades, codigos, 'coluna habilidades acompanha (filtros e banco)');
  // sem o campo: as habilidades não mudam
  const semCampo = { ...salva.estado.plano };
  delete semCampo.habilidades_bncc;
  const de = (await chamar('PATCH', `aulas/${r.aula.id}`, { token: nei, corpo: { plano: { ...semCampo, titulo: 'Outro título' } } })).dados.aula;
  assert.equal(de.titulo, 'Outro título');
});

test('paginação desempata datas iguais e rejeita cursor inválido', async () => {
  const db = await import('../lib/db.js');
  const token = await login('paginacao@example.org');
  const usuario = await db.usuarioDoToken(token);
  for (let i = 0; i < 3; i++) {
    await db.criarAula({ professor_id: usuario.id, assunto: 'Paginar', serie: 1, comunidade: true, atualizado_em: '2026-01-01T00:00:00.000Z' });
  }
  for (const rota of ['aulas', 'comunidade']) {
    const url = `${rota}?busca=Paginar&limite=2`;
    const a = (await chamar('GET', url, { token })).dados;
    const b = (await chamar('GET', `${url}&cursor=${encodeURIComponent(a.proxima)}`, { token })).dados;
    assert.equal(a.aulas.length, 2);
    assert.equal(b.proxima, null);
    assert.equal(new Set([...a.aulas, ...b.aulas].map((x) => x.id)).size, 3);
    assert.equal((await chamar('GET', url + '&cursor=ruim', { token })).status, 400);
  }
});
