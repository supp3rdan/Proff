// API das novidades: discursivas e redação, prova do banco, imagem no slide e etapas em paralelo (memória + IA simulada).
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
    url.searchParams.set('rota', url.pathname.slice(4));
    req.url = `/api/r?${url.searchParams}`;
    handler(req, res);
  });
  await new Promise((r) => servidor.listen(0, r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => servidor.close());

async function chamar(token, metodo, rota, corpo) {
  const r = await fetch(`${base}/v1/${rota}`, { method: metodo, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: corpo && JSON.stringify(corpo) });
  return { status: r.status, dados: await r.json() };
}
const login = async (email) => (await chamar('', 'POST', 'login-demo', { email })).dados.token;
async function esperar(token, id) {
  let juntas = 0;
  for (let i = 0; i < 400; i++) {
    const { tarefa } = (await chamar(token, 'GET', `tarefas/${id}`)).dados;
    juntas = Math.max(juntas, tarefa.etapas.filter((e) => e.situacao === 'gerando').length);
    if (['pronta', 'erro'].includes(tarefa.status)) return { ...tarefa, juntas };
    await new Promise((r) => setTimeout(r, 15));
  }
  throw new Error('tarefa não terminou');
}
async function novaAula(token, corpo, partes) {
  const { aula, tarefa } = (await chamar(token, 'POST', 'aulas', corpo)).dados;
  await esperar(token, tarefa.id);
  let ultima;
  for (const tipo of partes) ultima = await esperar(token, (await chamar(token, 'POST', `aulas/${aula.id}/gerar`, { tipo })).dados.tarefa.id);
  return { id: aula.id, ultima, ler: async () => (await chamar(token, 'GET', `aulas/${aula.id}`)).dados.aula };
}

test('discursivas: sugerir, aceitar, preservar, apagar; outro professor não acessa; comunidade não leva nomes', async () => {
  const ana = await login('disc-ana@escola.br');
  const bia = await login('disc-bia@escola.br');
  const aula = await novaAula(ana, { serie: '1', assunto: 'Função afim' }, ['slides', 'prova']);
  const { prova } = (await aula.ler()).estado;
  const { numero } = prova.questoes.find((q) => q.tipo === 'discursiva');
  const rota = `aulas/${aula.id}/correcao/discursivas`;
  const respostas = [{ nome: 'Aluna Secreta', texto: 'Resposta completa, explicada passo a passo.' }, { nome: 'Bruno', texto: 'x = 2' }];

  assert.equal((await chamar(bia, 'POST', rota, { numero, respostas })).status, 404);
  assert.equal((await chamar(ana, 'POST', rota, { numero: 1, respostas })).status, 404, 'questão 1 é de múltipla escolha');
  assert.equal((await chamar(ana, 'POST', rota, { numero, respostas: Array(11).fill(respostas[0]) })).status, 400);

  const r = await chamar(ana, 'POST', rota, { numero, respostas });
  assert.equal(r.status, 200, JSON.stringify(r.dados));
  const lista = r.dados.correcao.discursivas[numero];
  assert.deepEqual(lista.map((x) => [x.nome, x.revisada, x.nota_final]), [['Aluna Secreta', false, null], ['Bruno', false, null]]);

  assert.equal((await chamar(ana, 'PATCH', rota, { numero, notas: [{ nome: 'Bruno', nota: 1.2 }] })).status, 400);
  const aceita = await chamar(ana, 'PATCH', rota, { numero, notas: [{ nome: 'bruno', nota: 0.4 }] });
  assert.equal(aceita.dados.correcao.discursivas[numero][1].nota_final, 0.4);

  // corrigir e apagar a múltipla escolha não mexe nas discursivas
  const n = prova.questoes.filter((q) => q.tipo === 'multipla').length;
  const lote = await chamar(ana, 'POST', `aulas/${aula.id}/correcao`, { texto: `Bruno: ${'A'.repeat(n)}` });
  assert.equal(lote.dados.correcao.discursivas[numero].length, 2);
  assert.equal(lote.dados.resumo.alunos.length, 1);
  assert.equal(lote.dados.resumo.alunos[0].total, n + 1);
  assert.equal((await chamar(ana, 'POST', `aulas/${aula.id}/correcao`, { texto: '' })).dados.correcao.discursivas[numero].length, 2);

  // comunidade: quem copia a aula não recebe os alunos
  const pub = await chamar(ana, 'POST', `aulas/${aula.id}/publicar`, { comunidade: true });
  assert.equal(pub.status, 200);
  const copia = await chamar(bia, 'POST', `comunidade/${aula.id}/usar`);
  assert.equal(copia.status, 200, JSON.stringify(copia.dados));
  assert.ok(!JSON.stringify((await chamar(bia, 'GET', `aulas/${copia.dados.aula.id}`)).dados).includes('Aluna Secreta'));
  assert.ok(!JSON.stringify((await chamar(bia, 'GET', 'comunidade')).dados).includes('Aluna Secreta'));
  const dupla = (await chamar(ana, 'POST', `aulas/${aula.id}/duplicar`, {})).dados.aula;
  assert.equal((await chamar(ana, 'GET', `aulas/${dupla.id}`)).dados.aula.estado.correcao ?? null, null, 'a cópia começa sem correção');

  const fim = await chamar(ana, 'POST', `${rota}/apagar`, { numero });
  assert.equal(fim.dados.correcao, null);
});

test('redação: uma por vez, cinco competências, segunda opinião aponta a divergência', async () => {
  const ana = await login('red-ana@escola.br');
  const aula = await novaAula(ana, { serie: '3', materia: 'redacao', assunto: 'Acesso à água potável na Amazônia' }, ['slides', 'prova']);
  const q = (await aula.ler()).estado.prova.questoes.find((x) => x.proposta);
  assert.ok(q, 'a avaliação de Redação tem proposta');
  const rota = `aulas/${aula.id}/correcao/discursivas`;
  const texto = 'A água é um direito. '.repeat(40);
  assert.equal((await chamar(ana, 'POST', rota, { numero: q.numero, respostas: [{ nome: 'A', texto }, { nome: 'B', texto }] })).status, 400);
  const uma = (await chamar(ana, 'POST', rota, { numero: q.numero, respostas: [{ nome: 'A', texto }] })).dados.correcao.discursivas[q.numero][0];
  assert.deepEqual([uma.sugestao.situacao, uma.sugestao.nota, uma.sugestao.criterios.length], ['ok', 0.68, 5]);
  const duas = (await chamar(ana, 'POST', rota, { numero: q.numero, segunda: true, respostas: [{ nome: 'A', texto }] })).dados.correcao.discursivas[q.numero];
  assert.equal(duas.length, 1, 'mesmo aluno: substitui');
  assert.match(duas[0].sugestao.alertas[0], /Competência 5/);
});

test('prova do banco: substitui, mantém a ordem escolhida e não usa questão de outro professor', async () => {
  const ana = await login('banco-ana@escola.br');
  const bia = await login('banco-bia@escola.br');
  await novaAula(ana, { serie: '1', assunto: 'Função afim' }, ['slides', 'prova']);
  const nova = await novaAula(ana, { serie: '1', assunto: 'Função afim' }, []);
  const { questoes } = (await chamar(ana, 'GET', 'questoes?serie=1&materia=matematica')).dados;
  const multiplas = questoes.filter((q) => q.tipo === 'multipla');
  const ids = [multiplas[2], multiplas[0]].map((q) => q.id);
  const r = await chamar(ana, 'POST', `aulas/${nova.id}/questoes-do-banco`, { ids, substituir: true });
  assert.equal(r.status, 200, JSON.stringify(r.dados));
  assert.deepEqual(r.dados.prova.questoes.map((q) => q.enunciado), [multiplas[2].enunciado, multiplas[0].enunciado]);
  assert.deepEqual(r.dados.prova.questoes.map((q) => q.numero), [1, 2]);
  const mais = await chamar(ana, 'POST', `aulas/${nova.id}/questoes-do-banco`, { ids: [multiplas[1].id] });
  assert.equal(mais.dados.prova.questoes.length, 3);
  const deBia = await novaAula(bia, { serie: '1', assunto: 'Função afim' }, []);
  assert.notEqual((await chamar(bia, 'POST', `aulas/${deBia.id}/questoes-do-banco`, { ids, substituir: true })).status, 200);
});

test('imagem: confere o conteúdo do arquivo e o endereço que entra no slide', async () => {
  const ana = await login('img-ana@escola.br');
  const aula = await novaAula(ana, { serie: '1', assunto: 'Função afim' }, ['slides']);
  assert.ok(aula.ultima.juntas > 1, 'partes geradas ao mesmo tempo');
  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const rota = `aulas/${aula.id}/imagem`;
  assert.equal((await chamar(ana, 'POST', rota, { dados: Buffer.from('<svg onload="alert(1)"/>').toString('base64') })).status, 400);
  assert.equal((await chamar(await login('img-bia@escola.br'), 'POST', rota, { dados: png })).status, 404);
  const { url } = (await chamar(ana, 'POST', rota, { dados: png })).dados;
  assert.match(url, /^data:image\/png/);

  const { slides } = (await aula.ler()).estado;
  const i = slides.slides.findIndex((s) => s.tipo === 'conteudo');
  const com = (imagem) => ({ ...slides, slides: slides.slides.map((s, k) => (k === i ? { ...s, imagem } : s)) });
  await chamar(ana, 'PATCH', `aulas/${aula.id}`, { slides: com({ url: 'https://rastreador.example/x.gif', autor: 'x', licenca: 'CC0' }) });
  assert.equal((await aula.ler()).estado.slides.slides[i].imagem, undefined);
  await chamar(ana, 'PATCH', `aulas/${aula.id}`, { slides: com({ url, autor: 'Profa. Ana' }) });
  assert.equal((await aula.ler()).estado.slides.slides[i].imagem.autor, 'Profa. Ana');
  const refeito = await chamar(ana, 'POST', `aulas/${aula.id}/regerar-slide`, { indice: i });
  assert.equal(refeito.status, 200, JSON.stringify(refeito.dados));
  assert.equal((await aula.ler()).estado.slides.slides[i].imagem.autor, 'Profa. Ana', 'refazer o texto mantém a imagem');
});
