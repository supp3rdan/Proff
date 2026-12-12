import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extrairJSON } from '../public/core/llm.js';
import { validarEntrada, ErroEntrada } from '../public/core/gerador.js';
import { latexParaTexto } from '../public/pptx.js';

test('extrairJSON conserta LaTeX com barra simples', () => {
  const bruto = String.raw`{"f": "$\frac{1}{2} \times 3 \neq \theta$", "g": "\(x\)"}`;
  const dados = extrairJSON(bruto);
  assert.equal(dados.f, String.raw`$\frac{1}{2} \times 3 \neq \theta$`);
  assert.equal(dados.g, String.raw`\(x\)`);
});

test('extrairJSON mantém LaTeX já escapado e acentos em \\u', () => {
  const bruto = '{"f": "$\\\\frac{a}{b}$", "t": "fun\\u00e7\\u00e3o"}';
  assert.deepEqual(extrairJSON(bruto), { f: '$\\frac{a}{b}$', t: 'função' });
});

test('extrairJSON aceita bloco ```json', () => {
  assert.deepEqual(extrairJSON('Aqui está:\n```json\n{"a": 1}\n```'), { a: 1 });
});

test('validarEntrada', () => {
  // sem etapa e matéria (clientes antigos): etapa da série e Matemática
  assert.deepEqual(validarEntrada({ serie: 2, assunto: ' Matrizes ' }),
    { etapa: 'medio', serie: '2', materia: 'matematica', habilidades: [], assunto: 'Matrizes', observacoes: '', nivel: 'regular' });
  assert.deepEqual(validarEntrada({ etapa: 'fundamental', serie: '7', materia: 'historia', habilidades: ['ef07hi02', 'EF07HI02'], assunto: 'Grandes navegações' }),
    { etapa: 'fundamental', serie: '7', materia: 'historia', habilidades: ['EF07HI02'], assunto: 'Grandes navegações', observacoes: '', nivel: 'regular' });
  assert.throws(() => validarEntrada({ serie: '1', assunto: 'x', nivel: 'hacker' }), ErroEntrada);
  assert.throws(() => validarEntrada({ serie: '4', assunto: 'x' }), ErroEntrada);
  assert.throws(() => validarEntrada({ serie: '1', assunto: '' }), ErroEntrada);
  assert.throws(() => validarEntrada({ etapa: 'medio', serie: '7', assunto: 'x' }), /6º ao 9º|1ª, 2ª ou 3ª/);
  assert.throws(() => validarEntrada({ serie: '7', materia: 'fisica', assunto: 'x' }), /Física não faz parte/);
  assert.throws(() => validarEntrada({ serie: '7', materia: 'historia', assunto: 'x', habilidades: ['EF08HI01'] }), /fora da BNCC/);
  assert.throws(() => validarEntrada({ serie: '7', materia: 'historia', assunto: 'x', habilidades: ['EF07HI01', 'EF07HI02', 'EF07HI03', 'EF07HI04'] }), /no máximo 3/);
});

test('catálogo: etapas, séries e matérias', async () => {
  const c = await import('../public/core/catalogo.js');
  assert.deepEqual(c.TODAS_AS_SERIES, [6, 7, 8, 9, 1, 2, 3]);
  assert.equal(c.etapaDaSerie('8'), 'fundamental');
  assert.equal(c.etapaDaSerie(3), 'medio');
  assert.equal(c.etapaDaSerie(4), null);
  assert.equal(c.rotuloSerie(7), '7º ano');
  assert.equal(c.rotuloSerie(1, { longo: true }), '1ª série do Ensino Médio');
  assert.deepEqual(c.materiasDaEtapa('fundamental').map((m) => m.id),
    ['lingua_portuguesa', 'matematica', 'ciencias', 'historia', 'geografia', 'lingua_inglesa', 'arte', 'educacao_fisica']);
  assert.equal(c.materiasDaEtapa('medio').length, 13);
  assert.equal(c.nomeMateria('lingua_portuguesa', 'medio'), 'Língua Portuguesa e Literatura');
  assert.equal(c.materiaNaEtapa('redacao', 'fundamental'), false);
  assert.equal(c.parteDisponivel('matematica', 'slides'), true);
  // fora da Matemática, uma parte só é liberada quando a matéria tem validador próprio (Passos 2 e 3: todas as matérias do Fundamental 2)
  // (Passos 2 a 4: todas as matérias já têm validador; `parteDisponivel` continua barrando uma parte que não esteja em `partes`)
  for (const m of c.MATERIAS) assert.deepEqual(m.partes, ['plano', 'slides', 'prova', 'interativa'], m.id);
  assert.deepEqual(c.partesEmPreparo('fisica'), []);
  // todas as matérias têm prompt-base e assuntos sugeridos em todas as séries da etapa
  const { baseDaMateria, etapasDoPlano } = await import('../public/core/prompt-base.js');
  const { assuntosSugeridos } = await import('../public/core/assuntos.js');
  for (const m of c.MATERIAS) {
    assert.ok(Array.isArray(baseDaMateria(m.id)?.regras) && baseDaMateria(m.id).visao, `prompt-base de ${m.id}`);
    if (m.id !== 'matematica') assert.ok(baseDaMateria(m.id).regras.length && baseDaMateria(m.id).roteiro.length, `regras próprias de ${m.id}`);
    assert.ok(etapasDoPlano(m.id).length >= 4, `roteiro de ${m.id}`);
    for (const e of m.etapas) for (const s of c.etapaPorId(e).series) assert.ok(assuntosSugeridos(m.id, s).length >= 3, `assuntos de ${m.id} ${s}`);
  }
});

test('BNCC oficial: códigos, séries e matérias', async () => {
  const { BNCC, infoDoCodigo, habilidadesDe, habilidadePorCodigo, relevantes, CODIGO_BNCC } = await import('../public/core/bncc.js');
  assert.equal(BNCC.length, 883);
  assert.ok(BNCC.every((h) => CODIGO_BNCC.test(h.codigo) && h.texto.length > 20), 'código e texto oficial');
  assert.equal(new Set(BNCC.map((h) => h.codigo)).size, BNCC.length, 'sem códigos repetidos');
  assert.deepEqual(infoDoCodigo('EF67LP01'), { etapa: 'fundamental', anos: [6, 7], componente: 'LP', competencia: null });
  assert.deepEqual(infoDoCodigo('EF69AR01').anos, [6, 7, 8, 9]);
  assert.deepEqual(infoDoCodigo('EM13CHS101'), { etapa: 'medio', anos: [1, 2, 3], componente: 'CHS', competencia: 1 });
  assert.equal(infoDoCodigo('EM13LP01').competencia, null);
  assert.equal(infoDoCodigo('XX'), null);
  // sequências sem buracos (EF07HI01…17, EM13MAT101…106 etc.)
  const porPrefixo = new Map();
  for (const h of BNCC) {
    const prefixo = h.codigo.replace(/\d+$/, (n) => (n.length === 3 ? n[0] : ''));
    porPrefixo.set(prefixo, [...(porPrefixo.get(prefixo) || []), h]);
  }
  for (const [prefixo, lista] of porPrefixo) {
    const numeros = lista.map((h) => Number(h.codigo.slice(prefixo.length)) % 100).sort((a, b) => a - b);
    assert.deepEqual(numeros, numeros.map((_, i) => i + 1), `sequência ${prefixo}`);
  }
  assert.deepEqual(habilidadesDe({ materia: 'historia', serie: 7 }).map((h) => h.codigo).slice(0, 2), ['EF07HI01', 'EF07HI02']);
  assert.equal(habilidadesDe({ materia: 'historia', serie: 7 }).length, 17);
  assert.ok(habilidadesDe({ materia: 'lingua_portuguesa', serie: 7 }).some((h) => h.codigo === 'EF69LP01'), 'LP do 7º inclui EF69LP');
  assert.equal(habilidadesDe({ materia: 'matematica', serie: 1 }).length, 43);
  assert.ok(habilidadesDe({ materia: 'fisica', serie: 2 }).every((h) => h.componente === 'CNT'));
  assert.deepEqual(habilidadesDe({ materia: 'fisica', serie: 7 }), [], 'Física não existe no Fundamental');
  assert.equal(habilidadePorCodigo('ef07hi06').texto, 'Comparar as navegações no Atlântico e no Pacífico entre os séculos XIV e XVI.');
  const lista = habilidadesDe({ materia: 'historia', serie: 7 });
  assert.ok(relevantes(lista, 'Grandes navegações', 5).some((h) => h.codigo === 'EF07HI06'));
  assert.equal(relevantes(lista, 'xyz', 5).length, 5);
});

test('prompts: cada matéria tem as suas regras; Matemática continua igual', async () => {
  const { promptPlano, promptVisaoGeral } = await import('../public/core/prompts.js');
  const hist = promptPlano({ serie: '7', materia: 'historia', assunto: 'Grandes navegações', habilidades: ['EF07HI06'], nivel: 'regular' }, {}, {});
  assert.match(hist.usuario, /7º ano do Ensino Fundamental/);
  assert.match(hist.usuario, /\[materia:historia\]/);
  assert.match(hist.usuario, /Comparar as navegações no Atlântico/);
  assert.match(hist.usuario, /"Análise de fontes históricas"/);
  assert.match(hist.sistema, /nunca invente|Nunca invente/i);
  assert.doesNotMatch(hist.sistema, /Fórmulas em LaTeX/);
  assert.match(hist.sistema, /Não use LaTeX/);
  const mat = promptVisaoGeral({ serie: '1', assunto: 'Função afim', nivel: 'regular' });
  assert.match(mat.sistema, /Fórmulas em LaTeX/);
  assert.match(mat.usuario, /\[materia:matematica\]/);
  assert.match(mat.usuario, /formulas/);
});

test('latexParaTexto deixa fórmulas legíveis no PowerPoint', () => {
  assert.equal(latexParaTexto('$\\frac{a}{b} \\cdot x^2$'), 'a/b · x²');
  assert.equal(latexParaTexto('$\\frac{x+1}{2}$'), '(x+1)/2');
  assert.equal(latexParaTexto('Custa R$ 5,00 e $\\sqrt{16} = 4$'), 'Custa R$ 5,00 e √(16) = 4');
  assert.equal(latexParaTexto('$2{,}5x \\neq 0$'), '2,5x ≠ 0');
});

test('troca de modelo quando o modelo foi desativado', async () => {
  const { criarClienteLLM } = await import('../public/core/llm.js');
  const usados = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, opcoes) => {
    const { model } = JSON.parse(opcoes.body);
    usados.push(model);
    if (model === 'modelo-velho') {
      return new Response(
        JSON.stringify([{ error: { code: 404, message: 'This model is no longer available. Please update your code to use models/gemini-9-flash.' } }]),
        { status: 404 }
      );
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok": true}' } }] }), { status: 200 });
  };
  try {
    const llm = criarClienteLLM({ chaves: { gemini: 'x' }, modelos: { gemini: 'modelo-velho' } });
    const r = await llm.gerarJSON({ sistema: 's', usuario: 'u', tarefa: 't' });
    assert.deepEqual(r.dados, { ok: true });
    assert.deepEqual(usados, ['modelo-velho', 'gemini-9-flash']);
  } finally {
    globalThis.fetch = original;
  }
});

test('envia reasoning_effort e repete sem ele se o modelo recusar', async () => {
  const { criarClienteLLM, limparCacheDeModelos } = await import('../public/core/llm.js');
  limparCacheDeModelos();
  const corpos = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, opcoes) => {
    const corpo = JSON.parse(opcoes.body);
    corpos.push(corpo);
    if ('reasoning_effort' in corpo) {
      return new Response(JSON.stringify({ error: { message: 'Invalid JSON payload received. Unknown name "reasoning_effort"' } }), { status: 400 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok": 1}' } }] }), { status: 200 });
  };
  try {
    const llm = criarClienteLLM({ chaves: { gemini: 'x' } });
    const r = await llm.gerarJSON({ sistema: 's', usuario: 'u', tarefa: 't' });
    assert.deepEqual(r.dados, { ok: 1 });
    assert.equal(corpos[0].reasoning_effort, 'low');
    assert.equal('reasoning_effort' in corpos[1], false);
    assert.equal(corpos[1].model, corpos[0].model);
  } finally {
    globalThis.fetch = original;
  }
});

test('tempo esgotado tenta o próximo modelo', async () => {
  const { criarClienteLLM } = await import('../public/core/llm.js');
  const usados = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, opcoes) => {
    const { model } = JSON.parse(opcoes.body);
    usados.push(model);
    if (model === 'lento') {
      await new Promise((_, rej) => opcoes.signal.addEventListener('abort', () => rej(opcoes.signal.reason)));
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok": 2}' } }] }), { status: 200 });
  };
  try {
    const llm = criarClienteLLM({ chaves: { openrouter: 'x' }, modelos: { openrouter: 'lento' }, timeoutMs: 50 });
    const vivo = setInterval(() => {}, 10); // o timer do AbortSignal.timeout não segura o processo no Node
    const r = await llm.gerarJSON({ sistema: 's', usuario: 'u', tarefa: 't' }).finally(() => clearInterval(vivo));
    assert.deepEqual(r.dados, { ok: 2 });
    assert.deepEqual(usados, ['lento', 'openrouter/free']);
  } finally {
    globalThis.fetch = original;
  }
});

test('organizarAula segue o roteiro padrão e insere os divisores', async () => {
  const { organizarAula } = await import('../public/core/estrutura.js');
  const deck = {
    titulo: 'Teste',
    slides: [
      { tipo: 'exercicio', titulo: 'E1', secao: 'teoria' }, // exercício fora do lugar
      { tipo: 'conteudo', titulo: 'F1', formula: 'x' }, // sem seção: vira fórmulas
      { tipo: 'resumo', titulo: 'R' },
      { tipo: 'conteudo', titulo: 'T1', secao: 'teoria' },
      { tipo: 'conteudo', titulo: 'I1', secao: 'introducao' },
      { tipo: 'exemplo', titulo: 'X1', secao: 'introducao' }, // exemplo vai para aplicações
    ],
  };
  const r = organizarAula(deck).slides.map((s) => (s.tipo === 'secao' ? `#${s.numero}` : s.titulo));
  assert.deepEqual(r, ['Teste', '#1', 'I1', '#2', 'T1', '#3', 'F1', '#4', 'X1', '#5', 'E1', 'R']);
});

test('chave colada no campo errado vai para o provedor certo', async () => {
  const { corrigirChaves, provedorDaChave } = await import('../public/core/llm.js');
  assert.equal(provedorDaChave('sk-or-v1-abc'), 'openrouter');
  assert.equal(provedorDaChave('gsk_abc'), 'groq');
  assert.equal(provedorDaChave('AQ.Ab8abc'), 'gemini');
  assert.equal(provedorDaChave('AIzaXYZ'), 'gemini');
  const r = corrigirChaves({ gemini: 'AQ.x', groq: 'sk-or-v1-y' });
  assert.deepEqual(r.chaves, { gemini: 'AQ.x', openrouter: 'sk-or-v1-y' });
  assert.deepEqual(r.avisos, [{ campo: 'groq', dono: 'openrouter' }]);
});

test('modelo sobrecarregado (503) tenta o próximo modelo', async () => {
  const { criarClienteLLM, limparCacheDeModelos } = await import('../public/core/llm.js');
  limparCacheDeModelos();
  const usados = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, opcoes) => {
    const { model } = JSON.parse(opcoes.body);
    usados.push(model);
    if (model === 'cheio') {
      return new Response(JSON.stringify({ error: { code: 503, message: 'This model is currently experiencing high demand. Please try again later.' } }), { status: 503 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok": 3}' } }] }), { status: 200 });
  };
  try {
    const llm = criarClienteLLM({ chaves: { gemini: 'x' }, modelos: { gemini: 'cheio' } });
    const r = await llm.gerarJSON({ sistema: 's', usuario: 'u', tarefa: 't' });
    assert.deepEqual(r.dados, { ok: 3 });
    assert.equal(usados[0], 'cheio');
    assert.equal(usados.length, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test('Groq: Llama para texto e gpt-oss (raciocínio médio) para matemática', async () => {
  const { criarClienteLLM, limparCacheDeModelos } = await import('../public/core/llm.js');
  limparCacheDeModelos();
  const corpos = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, opcoes) => {
    corpos.push(JSON.parse(opcoes.body));
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok": 4}' } }] }), { status: 200 });
  };
  try {
    const llm = criarClienteLLM({ chaves: { gemini: 'g', groq: 'x' } });
    const r1 = await llm.gerarJSON({ sistema: 's', usuario: 'u', tarefa: 't', perfil: 'texto' });
    const r2 = await llm.gerarJSON({ sistema: 's', usuario: 'u', tarefa: 't', perfil: 'matematica' });
    assert.equal(corpos[0].model, 'llama-3.3-70b-versatile');
    assert.equal('reasoning_effort' in corpos[0], false);
    assert.equal(corpos[1].model, 'openai/gpt-oss-120b');
    assert.equal(corpos[1].reasoning_effort, 'medium');
    assert.equal(r1.provedor, 'groq · llama-3.3-70b');
    assert.equal(r2.provedor, 'groq · gpt-oss-120b');
  } finally {
    globalThis.fetch = original;
  }
});

test('limite por minuto (429 "try again in") espera e repete o mesmo modelo', async () => {
  const { criarClienteLLM, limparCacheDeModelos } = await import('../public/core/llm.js');
  limparCacheDeModelos();
  const usados = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (_url, opcoes) => {
    const { model } = JSON.parse(opcoes.body);
    usados.push(model);
    if (usados.length === 1) {
      return new Response(JSON.stringify({ error: { message: 'Rate limit reached for tokens per minute (TPM). Please try again in 20ms.' } }), { status: 429 });
    }
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"ok": 5}' } }] }), { status: 200 });
  };
  try {
    const llm = criarClienteLLM({ chaves: { groq: 'x' } });
    const r = await llm.gerarJSON({ sistema: 's', usuario: 'u', tarefa: 't' });
    assert.deepEqual(r.dados, { ok: 5 });
    assert.deepEqual(usados, ['llama-3.3-70b-versatile', 'llama-3.3-70b-versatile']);
  } finally {
    globalThis.fetch = original;
  }
});

test('avaliador de expressões: contas, multiplicação implícita e segurança', async () => {
  const { compilarExpressao: c } = await import('../public/core/expressao.js');
  assert.equal(c('a*x^2 + b*x + c').avaliar({ x: 2, a: 1, b: -3, c: 2 }), 0);
  assert.equal(c('2x + 1').avaliar({ x: 3 }), 7);
  assert.equal(c('3(x+1)').avaliar({ x: 1 }), 6);
  assert.equal(c('-x^2').avaliar({ x: 3 }), -9);
  assert.equal(c('2,5x').avaliar({ x: 2 }), 5);
  assert.ok(Math.abs(c('sin(pi/2)').avaliar() - 1) < 1e-12);
  assert.ok(Number.isNaN(c('1/0').avaliar()));
  assert.throws(() => c('x; alert(1)'));
  assert.throws(() => c('(x+1'));
  assert.deepEqual(c('alert(1)').variaveis.sort(), ['a', 'l', 'r', 't']); // vira letras soltas, nunca código
});

test('validação de visualizações e jogos descarta o que não serve', async () => {
  const { validarVisualizacoes, validarJogos } = await import('../public/core/interativa.js');
  const v = validarVisualizacoes([
    { tipo: 'funcao', titulo: 'ok', params: { expressao: 'a*x+b', parametros: [{ nome: 'a', min: -2, max: 2, valor: 1 }, { nome: 'b', min: 0, max: 5, valor: 9 }] } },
    { tipo: 'funcao', params: { expressao: 'alert(1)' } }, // letras que não são parâmetros
    { tipo: 'funcao', params: { expressao: 'y+1' } }, // sem x
    { tipo: 'inexistente', params: {} },
    { tipo: 'barras', params: { rotulos: ['a'], valores: [1] } }, // poucas barras
    { tipo: 'geometria', params: { figura: 'hexagono' } }, // figura desconhecida vira retângulo
  ]);
  assert.equal(v.length, 2);
  assert.equal(v[0].params.parametros[1].valor, 5); // valor limitado ao máximo
  assert.equal(v[1].params.figura, 'retangulo');

  const j = validarJogos({
    quiz: [{ pergunta: 'p', alternativas: ['a', 'b'], correta: 1 }, { pergunta: 'p', alternativas: ['a', 'b'], correta: 5 }],
    verdadeiro_falso: [{ afirmacao: 'x', verdadeiro: 'sim' }, { afirmacao: 'y', verdadeiro: false }],
    pares: [{ termo: 'a', significado: 'b' }],
    desafios: [{ pergunta: 'q', resposta: '12.5' }, { pergunta: 'q', resposta: 'doze' }],
  });
  assert.equal(j.quiz.length, 1);
  assert.equal(j.verdadeiro_falso.length, 1);
  assert.equal(j.pares.length, 0); // menos de 3 pares não vira jogo
  assert.deepEqual(j.desafios.map((d) => d.resposta), [12.5]);
});

test('BNCC e matérias do código são as mesmas do SQL', async () => {
  const { readFileSync } = await import('node:fs');
  const { BNCC } = await import('../public/core/bncc.js');
  const { MATERIAS, nomeMateria } = await import('../public/core/catalogo.js');
  const ler = (nome) => readFileSync(new URL(`../supabase/migrations/${nome}`, import.meta.url), 'utf8');
  // habilidades: gere de novo com `node scripts/bncc-sql.js > supabase/migrations/20261211000001_bncc_completa.sql`
  const texto = (s) => (s === 'null' ? null : s.slice(1, -1).replace(/''/g, "'"));
  const doSql = [...ler('20261211000001_bncc_completa.sql').matchAll(/^  \('(E[A-Z0-9]+)', '(\w+)', '(\w+)', '\{([\d,]+)\}', (\d|null), ('(?:[^']|'')*'), ('(?:[^']|'')*'|null)\)/gm)]
    .map((m) => ({ codigo: m[1], etapa: m[2], componente: m[3], anos: m[4].split(',').map(Number), competencia: m[5] === 'null' ? null : Number(m[5]), texto: texto(m[6]), resumo: texto(m[7]) }));
  assert.equal(doSql.length, BNCC.length);
  assert.deepEqual(doSql, BNCC.map(({ codigo, etapa, componente, anos, competencia, texto: t, resumo }) => ({ codigo, etapa, componente, anos, competencia, texto: t, resumo })));
  // matérias
  const seed = [...ler('20261211000000_materias.sql').matchAll(/^  \('([a-z_]+)', '([^']+)', array\[([^\]]+)\], \d+\)/gm)]
    .map((m) => ({ id: m[1], nome: m[2], etapas: m[3].replace(/'/g, '').split(',') }));
  assert.deepEqual(seed, MATERIAS.map((m) => ({ id: m.id, nome: nomeMateria(m.id), etapas: m.etapas })));
});

test('BNCC: só códigos da lista oficial ficam no plano', async () => {
  const { conferirBncc } = await import('../public/core/gerador.js');
  const lista = [{ codigo: 'EM13MAT302', resumo: 'Funções de 1º e 2º graus' }];
  assert.deepEqual(conferirBncc([{ codigo: 'em13mat302' }, { codigo: 'EM13MAT999' }, { codigo: 'EM13MAT302' }], lista), [{ codigo: 'EM13MAT302', descricao: 'Funções de 1º e 2º graus' }]);
});

test('versões A/B: gabarito acompanha as alternativas embaralhadas', async () => {
  const { criarVersoes } = await import('../public/core/versoes.js');
  const prova = { questoes: [
    { numero: 1, tipo: 'multipla', alternativas: ['1', '2', '3', '4', '5'], resposta: 'C' },
    { numero: 2, tipo: 'discursiva', alternativas: [], resposta: 'x = 2' },
    { numero: 3, tipo: 'multipla', alternativas: ['a', 'b', 'c', 'd', 'e'], resposta: 'A' },
  ] };
  const v = criarVersoes(prova, 'semente');
  assert.deepEqual(v.A.map((q) => q.resposta), ['C', 'x = 2', 'A']);
  for (const q of v.B.filter((x) => x.tipo === 'multipla')) {
    const original = prova.questoes.find((x) => x.numero === q.original);
    assert.equal(q.alternativas['ABCDE'.indexOf(q.resposta)], original.alternativas['ABCDE'.indexOf(original.resposta)]);
  }
  assert.deepEqual(criarVersoes(prova, 'semente').B, v.B); // mesma semente, mesmas versões
});

test('endereço do Supabase é limpo', async () => {
  const { urlSupabase } = await import('../lib/db.js');
  for (const v of ['https://abc.supabase.co', ' https://abc.supabase.co/ ', 'https://abc.supabase.co/rest/v1/', 'abc.supabase.co', '"https://abc.supabase.co/auth/v1"', 'https://supabase.com/dashboard/project/abc/settings/api'])
    assert.equal(urlSupabase(v), 'https://abc.supabase.co');
  assert.equal(urlSupabase(''), '');
});

test('fórmula em LaTeX sem $ ganha delimitadores', async () => {
  const { delimitarLatex: d } = await import('../public/core/latex.js');
  assert.equal(d('Identifique f_i = 50 e N = 200; aplique \\frac{f_i}{N} = \\frac{50}{200} = 0,25.'),
    'Identifique $f_i = 50$ e N = 200; aplique $\\frac{f_i}{N} = \\frac{50}{200} = 0{,}25$.');
  assert.equal(d('A área é $A = \\pi r^2$ e custa R$ 20,00.'), 'A área é $A = \\pi r^2$ e custa R$ 20,00.');
  assert.equal(d('Texto sem fórmula, a e o.'), 'Texto sem fórmula, a e o.');
  const { segmentar } = await import('../public/pptx-matematica.js');
  assert.deepEqual(segmentar('Calcule \\sqrt{16}.'), [{ texto: 'Calcule ' }, { mat: '\\sqrt{16}' }, { texto: '.' }]);
});

test('documento .docx do planejamento: tabela do bimestre, sem LaTeX e com nome de arquivo limpo', async () => {
  const { createRequire } = await import('node:module');
  const docx = createRequire(import.meta.url)('docx');
  const { montarDocumentoPlanejamento, nomeArquivoPlanejamento, textoSemLatex } = await import('../public/core/planejamento-docx.js');
  const { validarPlanejamento } = await import('../public/core/gerador.js');
  const { habilidadesDe } = await import('../public/core/bncc.js');
  const BNCC_PADRAO = habilidadesDe({ materia: 'matematica', serie: 1 });
  const planejamento = validarPlanejamento({
    ementa: 'Funções.', habilidades: [{ codigo: 'EM13MAT302' }, { codigo: 'XX' }], objetivos: ['Calcular $\\frac{1}{2}$ de um valor.'],
    conteudos: [{ tema: 'Função afim', topicos: ['Gráfico'] }], competencias_gerais: [2, 2, 11, 1], avaliacao: ['Prova'],
  }, BNCC_PADRAO);
  assert.deepEqual(planejamento.competencias_gerais, [1, 2]);
  assert.deepEqual(planejamento.competencias_especificas, [3]);
  assert.equal(planejamento.area_competencias, 'MAT');
  assert.match(planejamento.competencias_especificas_texto[3], /^Utilizar estratégias, conceitos/);
  assert.match(planejamento.habilidades[0].descricao, /^Construir modelos empregando as funções polinomiais/, 'texto oficial da habilidade');
  assert.throws(() => validarPlanejamento({ objetivos: [], conteudos: [] }, BNCC_PADRAO));
  assert.equal(textoSemLatex('Calcule $\\frac{1}{2} \\cdot x$'), 'Calcule (1)/(2) · x');
  const s = { serie: 1, bimestre: 2, quantidade: 2, titulo: 'Funções: afim/quadrática', conteudos: 'Funções', itens: [{ ordem: 1, assunto: 'Afim', objetivo: 'o', observacoes: '' }],
    detalhes: { planejamento, cabecalho: { professor: 'Ana', escola: 'Escola X' } } };
  assert.equal(nomeArquivoPlanejamento(s), 'Planejamento 2º bimestre 1ª serie - Funcoes afimquadratica.docx');
  assert.equal(nomeArquivoPlanejamento({ serie: 7, materia: 'historia' }), 'Planejamento 7º ano - Historia.docx');
  const { removerPastasDoZip } = await import('../public/core/planejamento-docx.js');
  const bruto = new Uint8Array(await docx.Packer.toBuffer(montarDocumentoPlanejamento(docx, s)));
  const limpo = removerPastasDoZip(bruto);
  // nomes do diretório central do ZIP
  const nomes = (z) => {
    const b = Buffer.from(z);
    const lista = [];
    for (let i = b.indexOf('PK\x01\x02', 0, 'latin1'); i >= 0; i = b.indexOf('PK\x01\x02', i + 4, 'latin1')) lista.push(b.toString('utf8', i + 46, i + 46 + b.readUInt16LE(i + 28)));
    return lista;
  };
  assert.ok(nomes(bruto).some((n) => n.endsWith('/')), 'a biblioteca gera pastas');
  assert.ok(limpo[0] === 0x50 && limpo[1] === 0x4b, 'continua sendo um ZIP');
  assert.deepEqual(nomes(limpo), nomes(bruto).filter((n) => !n.endsWith('/')));
  assert.ok(nomes(limpo).includes('word/document.xml'));
});

test('validadores: grandezas com unidade (Ciências)', async () => {
  const { compararGrandezas, lerUnidade, alertaDeUnidade } = await import('../public/core/validadores.js');
  assert.equal(compararGrandezas('36 km/h', '10 m/s'), true);
  assert.equal(compararGrandezas('3 g/cm³', '3000 kg/m³'), true);
  assert.equal(compararGrandezas('2 kg', '2000 g'), true);
  assert.equal(compararGrandezas('1,5 L', '1500 mL'), true);
  assert.equal(compararGrandezas('72 quilômetros por hora', '20 metros por segundo'), true);
  assert.equal(compararGrandezas('5 m', '5 s'), false, 'dimensões diferentes');
  assert.equal(compararGrandezas('2 kg', '2 g'), false, 'mesma grandeza, valor diferente');
  assert.equal(compararGrandezas('0,25 m', '25 cm'), true, 'vírgula decimal');
  assert.equal(compararGrandezas('12', '12 m'), null, 'número de um lado e grandeza do outro: a IA decide');
  assert.equal(compararGrandezas('porque flutua', 'flutua'), null);
  assert.equal(lerUnidade('furlong'), null);
  assert.deepEqual(lerUnidade('m/s2').dim, lerUnidade('m/s²').dim);
  assert.match(alertaDeUnidade({ tipo: 'discursiva', enunciado: 'Qual é a massa do objeto?', resposta: '450' }), /sem unidade/);
  assert.equal(alertaDeUnidade({ tipo: 'discursiva', enunciado: 'Qual é a massa do objeto?', resposta: '450 g' }), null);
});

test('validadores: segurança em experimentos de Ciências', async () => {
  const v = await import('../public/core/validadores.js');
  assert.deepEqual(v.riscosDoTexto('Coloque o ovo em um copo de água.'), []);
  assert.ok(v.riscosDoTexto('Aqueça a água até ferver e use uma tesoura para cortar.').length >= 2);
  // experimento com risco e sem aviso: o aviso entra por código
  const [ajustado] = v.garantirSegurancaNosSlides([{ tipo: 'exemplo', titulo: 'Experimento', enunciado: 'Ferver água no fogão.', passos: ['Coloque a água na panela', 'Leve ao fogo'], resposta: 'Vapor.' }]);
  assert.match(ajustado.passos[0], /^⚠ Segurança:/);
  // já tem aviso: não duplica
  const [igual] = v.garantirSegurancaNosSlides([{ tipo: 'exemplo', titulo: 'x', enunciado: 'Ferver água.', passos: ['Cuidado: o professor faz esta parte'], resposta: '' }]);
  assert.equal(igual.passos.length, 1);
  const plano = v.garantirSegurancaNoPlano({ etapas: [{ nome: 'Experimento ou demonstração', descricao: 'Aquecer água até ferver.' }, { nome: 'Fechamento', descricao: 'Aquecer a conversa.' }] });
  assert.match(plano.etapas[0].descricao, /⚠ Segurança/);
  assert.doesNotMatch(plano.etapas[1].descricao, /Segurança/);
});

test('validadores: estrutura das questões e texto-base (Língua Portuguesa)', async () => {
  const { validarQuestoesDaMateria } = await import('../public/core/validadores.js');
  const boa = { numero: 1, tipo: 'multipla', enunciado: 'Texto criado para esta prova: “Na feira do bairro, seu Nilo vende laranjas há muitos anos.” O que ele vende?', alternativas: ['a', 'b', 'c', 'd', 'e'], resposta: 'B' };
  const semTexto = { numero: 2, tipo: 'multipla', enunciado: 'De acordo com o texto, quem é o narrador?', alternativas: ['a', 'b', 'c', 'd', 'e'], resposta: 'A' };
  const repetida = { numero: 3, tipo: 'multipla', enunciado: 'Qual é o sujeito?', alternativas: ['a', 'a', 'c', 'd', 'e'], resposta: 'F' };
  const duvida = { numero: 4, tipo: 'discursiva', enunciado: 'Quem escreveu o poema? [CONFERIR]', alternativas: [], resposta: 'Autor' };
  const total = validarQuestoesDaMateria('lingua_portuguesa', [boa, semTexto, repetida, duvida]);
  assert.equal(total, 3);
  assert.equal(boa.verificacao.confere, null, 'questão boa não é marcada');
  assert.match(semTexto.verificacao.alertas[0], /texto que não aparece/);
  assert.ok(repetida.verificacao.alertas.length >= 2, 'alternativas repetidas e gabarito inexistente');
  assert.match(duvida.verificacao.alertas[0], /CONFERIR/);
  assert.equal(semTexto.verificacao.confere, false);
});

const c_materiasSemMatematica = () => ['lingua_portuguesa', 'ciencias', 'historia', 'geografia', 'lingua_inglesa', 'arte', 'educacao_fisica', 'fisica', 'quimica', 'biologia', 'filosofia', 'sociologia', 'redacao'];

test('partes da aula por matéria: sem "Fórmulas" fora das matérias de fórmulas, numeradas e com roteiro do plano', async () => {
  const { secoesDaMateria, SECOES, montarApresentacao } = await import('../public/core/estrutura.js');
  assert.equal(secoesDaMateria('matematica'), SECOES);
  for (const m of c_materiasSemMatematica()) {
    const partes = secoesDaMateria(m);
    const comFormulas = ['fisica', 'quimica'].includes(m); // só as matérias de equações mantêm a parte "Fórmulas"
    assert.deepEqual(partes.map((p) => p.id), comFormulas ? ['introducao', 'teoria', 'formulas', 'aplicacoes', 'pratica'] : ['introducao', 'teoria', 'aplicacoes', 'pratica'], m);
    assert.deepEqual(partes.map((p) => p.numero), comFormulas ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]);
    // a etapa de cada parte existe no plano da matéria (o prompt do material usa a etapa do plano)
    const { etapasDoPlano } = await import('../public/core/prompt-base.js');
    for (const p of partes) assert.ok(etapasDoPlano(m).includes(p.etapa), `${m}: ${p.etapa}`);
  }
  // slide com "formula" perdido na IA vai para a teoria, sem criar uma parte inexistente
  const deck = montarApresentacao({ titulo: 'x' }, { introducao: [], teoria: [{ tipo: 'conteudo', titulo: 'a', formula: 'x' }] }, { materia: 'ciencias', serie: '8', assunto: 'x' });
  assert.ok(deck.slides.every((s) => s.tipo !== 'secao' || s.secao !== 'formulas'));
  assert.equal(deck.slides.find((s) => s.tipo === 'secao').titulo, 'Explanação dos conceitos');
  assert.equal(deck.slides.find((s) => s.titulo === 'a').secaoTitulo, 'Explanação dos conceitos');
});

test('validadores: datas, séculos, dados com fonte, inglês e plano de Educação Física', async () => {
  const v = await import('../public/core/validadores.js');
  assert.deepEqual(v.problemasDeDatas('Cabral chegou ao Brasil em 1500, no século XVI.'), []);
  assert.match(v.problemasDeDatas('A Revolução foi no século XVIII, em 1492.')[0], /1492/);
  assert.match(v.problemasDeDatas('Em 2090 isso aconteceu.')[0], /futuro/);
  assert.deepEqual(v.problemasDeDatas('Em 300 a.C., no século IV, em 1492.'), [], 'a.C. fica de fora');
  assert.equal(v.dadoSemFonte('O Brasil tem 200 milhões de habitantes.'), true);
  assert.equal(v.dadoSemFonte('Segundo o IBGE (2022), o Brasil tem 203 milhões de habitantes.'), false);
  assert.ok(v.palavrasEmIngles('She goes to school at eight.') >= 3);
  assert.equal(v.palavrasEmIngles('A raiz quadrada de nove'), 0);
  const q = { numero: 1, tipo: 'multipla', enunciado: 'Qual a capital da França?', alternativas: ['a', 'b', 'c', 'd', 'e'], resposta: 'A' };
  assert.equal(v.validarQuestoesDaMateria('lingua_inglesa', [q]), 1);
  const dado = { numero: 2, tipo: 'discursiva', enunciado: 'A cidade tem 3 milhões de habitantes. Explique.', alternativas: [], resposta: 'x' };
  assert.equal(v.validarQuestoesDaMateria('geografia', [dado]), 1);
  const [s1] = v.marcarDatasNosSlides([{ tipo: 'conteudo', titulo: 'Colombo', topicos: ['Chegou em 1592, no século XV'], notas: '' }]);
  assert.match(s1.notas, /Confira as datas/);
  // Educação Física: aquecimento, volta à calma e soma dos tempos
  const plano = { duracao: '2 aulas de 50 minutos', etapas: [{ nome: 'Atividade principal', duracao: '40 min', descricao: 'Jogo.' }, { nome: 'Roda de conversa', duracao: '10 min', descricao: 'Conversa.' }] };
  const avisos = v.avisosDoPlano('educacao_fisica', plano, {});
  assert.ok(avisos.some((a) => /aquecimento/.test(a)) && avisos.some((a) => /volta à calma/.test(a)) && avisos.some((a) => /somam 50 min/.test(a)), avisos.join('|'));
  assert.deepEqual(v.avisosDoPlano('matematica', plano, {}), []);
});

test('validadores: equações químicas balanceadas (Química)', async () => {
  const v = await import('../public/core/validadores.js');
  assert.deepEqual(v.contarAtomos('Ca(OH)2'), { Ca: 1, O: 2, H: 2 });
  assert.deepEqual(v.contarAtomos('H₂O'), { H: 2, O: 1 });
  assert.equal(v.contarAtomos('abc'), null);
  assert.deepEqual(v.equacoesDesbalanceadas('2 H2 + O2 -> 2 H2O'), []);
  assert.deepEqual(v.equacoesDesbalanceadas('N2 + 3 H2 → 2 NH3'), []);
  assert.deepEqual(v.equacoesDesbalanceadas('2 Al + 3 Cl2 -> 2 AlCl3'), []);
  assert.equal(v.equacoesDesbalanceadas('H2 + O2 -> H2O').length, 1);
  assert.equal(v.equacoesDesbalanceadas('Fe + O2 -> Fe2O3').length, 1);
  // questão: a equação do comando "Balanceie" não conta; a resposta desbalanceada, sim
  const certa = { numero: 1, tipo: 'discursiva', enunciado: 'Balanceie: N2 + H2 -> NH3.', alternativas: [], resposta: 'N2 + 3 H2 -> 2 NH3', resolucao: [] };
  const errada = { numero: 2, tipo: 'discursiva', enunciado: 'Balanceie: N2 + H2 -> NH3.', alternativas: [], resposta: 'N2 + H2 -> 2 NH3', resolucao: [] };
  assert.equal(v.validarQuestoesDaMateria('quimica', [certa, errada]), 1);
  assert.match(errada.verificacao.alertas[0], /desbalanceada/);
  const [slide] = v.marcarEquacoesNosSlides([{ tipo: 'conteudo', titulo: 'Água', topicos: ['H2 + O2 -> H2O'], formula: '', notas: '' }]);
  assert.match(slide.notas, /desbalanceada/);
});

test('validadores: rubrica do ENEM na Redação e citações em Filosofia', async () => {
  const v = await import('../public/core/validadores.js');
  assert.equal(v.RUBRICA_ENEM.length, 5);
  assert.deepEqual(v.NOTAS_ENEM, [0, 40, 80, 120, 160, 200]);
  const proposta = { numero: 5, tipo: 'discursiva', enunciado: 'Tema: leitura. Texto I: a. Texto II: b.', alternativas: [], resposta: 'invenção da IA', resolucao: ['invenção'] };
  const [q] = v.prepararRedacao([proposta]);
  assert.match(q.enunciado, /dissertativo-argumentativo/);
  assert.match(q.enunciado, /direitos humanos/);
  assert.match(q.resposta, /rubrica do ENEM/);
  assert.equal(q.resolucao.length, 5 + 2, 'cinco competências, notas e aviso de nota zero');
  assert.equal(q.verificacao.confere, true);
  assert.equal(v.validarQuestoesDaMateria('redacao', [q]), 0);
  const sem = { numero: 6, tipo: 'discursiva', enunciado: 'Tema: leitura.', alternativas: [], resposta: 'x', resolucao: [] };
  v.prepararRedacao([sem]);
  assert.equal(v.validarQuestoesDaMateria('redacao', [sem]), 1, 'faltam os textos motivadores');
  const citacao = { numero: 1, tipo: 'discursiva', enunciado: 'Como disse Sócrates: “Só sei que nada sei e isso me basta”. Explique.', alternativas: [], resposta: 'x', resolucao: [] };
  assert.equal(v.validarQuestoesDaMateria('filosofia', [citacao]), 1);
  assert.match(citacao.verificacao.alertas[0], /citação literal/);
});

test('correção em lote: leitura, versões A/B, habilidades e sugestões de reforço', async () => {
  const c = await import('../public/core/correcao.js');
  const { criarVersoes } = await import('../public/core/versoes.js');
  const prova = { questoes: [
    { numero: 1, tipo: 'multipla', alternativas: ['a', 'b', 'c', 'd', 'e'], resposta: 'A', habilidade: 'EF07HI02' },
    { numero: 2, tipo: 'multipla', alternativas: ['a', 'b', 'c', 'd', 'e'], resposta: 'B', habilidade: 'EF07HI06' },
    { numero: 3, tipo: 'discursiva', alternativas: [], resposta: 'x' },
    { numero: 4, tipo: 'multipla', alternativas: ['a', 'b', 'c', 'd', 'e'], resposta: 'C', habilidade: 'INVENTADA' },
  ] };
  const plano = { habilidades_bncc: [{ codigo: 'EF07HI02', descricao: 'd2' }, { codigo: 'EF07HI06', descricao: 'd6' }] };
  const versoes = criarVersoes(prova, 'semente');
  // gabarito da versão B nas letras da própria versão B
  const gabaritoB = versoes.B.filter((q) => q.tipo === 'multipla').map((q) => q.resposta).join('');
  const texto = `Ana: A B C\n12 (B): ${gabaritoB}\nBruno; A; A - D\nlinha sem formato\nCaio: AB`;
  const { alunos, erros } = c.lerRespostasEmLote(texto, prova, versoes);
  assert.deepEqual(alunos.map((a) => [a.nome, a.versao]), [['Ana', 'A'], ['12', 'B'], ['Bruno', 'A']]);
  assert.equal(erros.length, 2, erros.join('|'));
  const corrigidos = c.corrigirLote(alunos, prova, versoes);
  assert.deepEqual(corrigidos.map((a) => a.acertos), [3, 3, 1]);
  assert.equal(corrigidos[2].porQuestao[2], null, 'em branco');
  const r = c.resumoDaCorrecao(corrigidos, prova, plano);
  assert.equal(r.porQuestao.find((q) => q.numero === 4).habilidade, null, 'código fora do plano não é aceito');
  const h6 = r.porHabilidade.find((h) => h.codigo === 'EF07HI06');
  assert.equal(h6.percentual, 2 / 3);
  assert.equal(h6.descricao, 'd6');
  assert.ok(r.porHabilidade.some((h) => h.codigo === null), 'questão sem habilidade fica em grupo próprio');
  assert.deepEqual(r.grupoReforco, ['Bruno']);
  assert.ok(r.sugestoes.some((s) => /Bruno/.test(s)));
  // plano com uma habilidade só: todas as questões são dela
  assert.equal(c.habilidadeDaQuestao({}, { habilidades_bncc: [{ codigo: 'EM13MAT302' }] }), 'EM13MAT302');
  // painel da turma soma as aulas
  const turma = c.habilidadesDaTurma([{ estado: { prova, plano, correcao: { alunos: corrigidos } } }, { estado: {} }]);
  assert.deepEqual(turma.map((h) => h.codigo), ['EF07HI06', 'EF07HI02'].sort((a, b) => (a === 'EF07HI06' ? -1 : 1)));
  assert.ok(turma.every((h) => h.aulas === 1));
});

test('limite diário: o dia vira à meia-noite de Manaus', async () => {
  const { diaDeHoje } = await import('../lib/db.js');
  assert.equal(diaDeHoje(Date.parse('2026-12-12T03:30:00Z')), '2026-12-11', '23h30 em Manaus ainda é dia 11');
  assert.equal(diaDeHoje(Date.parse('2026-12-12T04:30:00Z')), '2026-12-12');
});

test('planejamento anual: 4 bimestres, BNCC conferida sem repetição e documento .docx', async () => {
  const { createRequire } = await import('node:module');
  const { inflateRawSync } = await import('node:zlib');
  const docx = createRequire(import.meta.url)('docx');
  const { validarPlanejamentoAnual } = await import('../public/core/gerador.js');
  const { habilidadesDe } = await import('../public/core/bncc.js');
  const { montarDocumentoPlanejamento, nomeArquivoPlanejamento, ehAnual } = await import('../public/core/planejamento-docx.js');
  const bncc = habilidadesDe({ materia: 'historia', serie: 7 });
  const bim = (n, codigos) => ({ bimestre: n, habilidades: codigos.map((codigo) => ({ codigo })), objetivos: [`Objetivo ${n}`], conteudos: [{ tema: `Tema ${n}`, topicos: ['a', 'b'] }] });
  const p = validarPlanejamentoAnual({
    ementa: 'O ano.', competencias_gerais: [1, 3, 3, 12], avaliacao: ['Prova'], recuperacao: 'Contínua.',
    bimestres: [bim(1, ['EF07HI01', 'EF07HI02']), bim(2, ['EF07HI02', 'EF07HI06', 'EF00XX00']), bim(3, ['EF07HI09']), bim(4, [])],
  }, bncc);
  assert.deepEqual(p.bimestres.map((b) => b.bimestre), [1, 2, 3, 4]);
  assert.deepEqual(p.bimestres[1].habilidades.map((h) => h.codigo), ['EF07HI06'], 'repetida e inventada saem');
  assert.match(p.bimestres[0].habilidades[0].descricao, /\w{10}/, 'texto oficial');
  assert.deepEqual(p.cobertura, { usadas: 4, total: bncc.length });
  assert.deepEqual(p.competencias_gerais, [1, 3]);
  assert.equal(p.objetivos, undefined, 'objetivos ficam dentro de cada bimestre');
  assert.throws(() => validarPlanejamentoAnual({ bimestres: [bim(1, []), bim(2, [])] }, bncc), /3º, 4º bimestre/);

  const s = { serie: 7, etapa: 'fundamental', materia: 'historia', titulo: 'Planejamento anual · História', conteudos: 'x', itens: [], detalhes: { abrangencia: 'anual', planejamento_anual: p, cabecalho: { professor: 'Ana' } } };
  assert.equal(ehAnual(s), true);
  assert.equal(nomeArquivoPlanejamento(s), 'Planejamento anual 7º ano - Planejamento anual Historia.docx');
  const zip = Buffer.from(await docx.Packer.toBuffer(montarDocumentoPlanejamento(docx, s)));
  // lê word/document.xml do ZIP (registro local: assinatura PK\x03\x04)
  const i = zip.indexOf('word/document.xml', 0, 'latin1') - 30;
  const inicio = i + 30 + zip.readUInt16LE(i + 26) + zip.readUInt16LE(i + 28);
  const xml = inflateRawSync(zip.subarray(inicio, inicio + zip.readUInt32LE(i + 18))).toString('utf8');
  for (const n of [1, 2, 3, 4]) assert.ok(xml.includes(`${n}º BIMESTRE`), `tabela do ${n}º bimestre`);
  assert.ok(xml.includes('PLANEJAMENTO DO ANO LETIVO'));
  assert.ok(xml.includes('EF07HI06'));
  assert.ok(!xml.includes('SEQUÊNCIA DE AULAS'), 'o anual não tem a tabela de aulas');
});

test('BNCC em partes pequenas (para colar no SQL Editor pelo celular) tem as mesmas 883 habilidades da migration', async () => {
  const { execFileSync } = await import('node:child_process');
  const { mkdtempSync, readdirSync, readFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const pasta = mkdtempSync(join(tmpdir(), 'bncc-'));
  execFileSync('node', ['scripts/bncc-sql.js', '--max-bytes=22000', `--saida=${pasta}`], { cwd: join(import.meta.dirname, '..') });
  const arquivos = readdirSync(pasta).sort();
  assert.ok(arquivos.length >= 8 && arquivos.length <= 20, `${arquivos.length} partes`);
  const codigos = [];
  for (const nome of arquivos) {
    const sql = readFileSync(join(pasta, nome), 'utf8');
    assert.ok(Buffer.byteLength(sql) < 28000, `${nome} cabe na colagem (o editor corta perto de 32 mil caracteres)`);
    assert.match(sql, /on conflict \(codigo\) do update set[\s\S]*;\n$/, `${nome} é um comando completo`);
    codigos.push(...[...sql.matchAll(/^  \('(E[A-Z0-9]+)'/gm)].map((m) => m[1]));
  }
  const inteiro = [...readFileSync(join(import.meta.dirname, '..', 'supabase/migrations/20261211000001_bncc_completa.sql'), 'utf8').matchAll(/^  \('(E[A-Z0-9]+)'/gm)].map((m) => m[1]);
  assert.equal(codigos.length, 883);
  assert.deepEqual(codigos, inteiro, 'mesma ordem e mesmos códigos');
  // o repositório guarda as partes geradas (supabase/bncc-em-partes): conferir que não ficaram para trás
  const guardadas = readdirSync(join(import.meta.dirname, '..', 'supabase/bncc-em-partes')).sort();
  assert.deepEqual(guardadas, arquivos, 'gere de novo: node scripts/bncc-sql.js --max-bytes=22000');
  for (const nome of arquivos) assert.equal(readFileSync(join(import.meta.dirname, '..', 'supabase/bncc-em-partes', nome), 'utf8'), readFileSync(join(pasta, nome), 'utf8'), `${nome} desatualizada`);
});

// ---------------------------------------------------------------------------
// Correções de uso (capa multi-matéria, correção em lote, botões, modais, polling, aula interativa)
// ---------------------------------------------------------------------------

test('capa dos slides: matéria e série reais, e π só em Matemática', async () => {
  const { ehMatematica, rotuloDaCapa } = await import('../public/core/catalogo.js');
  const { montarApresentacao } = await import('../public/core/estrutura.js');
  assert.equal(ehMatematica(undefined), true, 'aula antiga (sem matéria) era de Matemática');
  assert.equal(ehMatematica('matematica'), true);
  assert.equal(ehMatematica('historia'), false);
  assert.equal(rotuloDaCapa({ materia: 'historia', serie: '7' }), 'HISTÓRIA · 7º ANO DO ENSINO FUNDAMENTAL');
  assert.equal(rotuloDaCapa({ materia: 'lingua_portuguesa', serie: 2 }), 'LÍNGUA PORTUGUESA E LITERATURA · 2ª SÉRIE DO ENSINO MÉDIO');
  assert.equal(rotuloDaCapa({ serie: 1 }), 'MATEMÁTICA · 1ª SÉRIE DO ENSINO MÉDIO', 'sem matéria: Matemática');
  const capaDe = (entrada) => montarApresentacao({ titulo: 'T' }, {}, { assunto: 'x', ...entrada }).slides.find((s) => s.tipo === 'capa');
  assert.equal(capaDe({ materia: 'historia', serie: '7' }).materia, 'historia');
  assert.equal(ehMatematica(capaDe({ materia: 'historia', serie: '7' }).materia), false, 'capa de História sem π');
  assert.equal(capaDe({ serie: '1' }).materia, 'matematica');
  assert.equal(capaDe({ materia: 'fisica', serie: '1' }).rotulo, 'Física');
});

test('correção em lote: com linhas erradas a caixa mantém o que o professor colou', async () => {
  const { textoDaCaixaDeCorrecao, textoDosAlunos } = await import('../public/core/correcao.js');
  const salvos = [{ nome: 'Ana', versao: 'A', respostas: ['A', null, 'C'] }, { nome: '12', versao: 'B', respostas: ['D', 'B', 'E'] }];
  assert.equal(textoDosAlunos(salvos), 'Ana: A - C\n12 (B): D B E');
  const colado = 'Ana: A - C\nlinha sem formato\n12 (B): D B E';
  assert.equal(textoDaCaixaDeCorrecao(salvos, { texto: colado, erros: ['Linha 2: use o formato "Nome: A C B D".'] }), colado, 'erros: texto colado');
  assert.equal(textoDaCaixaDeCorrecao(salvos, { texto: colado, erros: [] }), textoDosAlunos(salvos), 'sem erros: o salvo');
  assert.equal(textoDaCaixaDeCorrecao(salvos, null), textoDosAlunos(salvos));
  assert.equal(textoDaCaixaDeCorrecao(undefined, null), '', 'nada salvo e nada colado');
});

test('edição de questão: enunciado, resposta, alternativas e letra do gabarito', async () => {
  const { validarEdicaoDeQuestao: v } = await import('../public/core/validadores.js');
  const m = (resposta, alternativas = ['a', 'b', 'c', 'd'], enunciado = 'Quanto é 2+2?') => v({ tipo: 'multipla', enunciado, resposta, alternativas });
  assert.deepEqual(m('b').erros, []);
  assert.equal(m('b').questao.resposta, 'B', 'letra em maiúscula');
  assert.equal(m('(c)').questao.resposta, 'C');
  assert.equal(m(' D) ').questao.resposta, 'D');
  assert.match(m('E').erros[0], /de A a D/, 'E não existe com 4 alternativas');
  assert.match(m('5').erros[0], /letra/);
  assert.match(m('').erros[0], /resposta não pode ficar vazia/);
  assert.match(m('A', ['a', 'b'], '   ').erros.join(), /enunciado não pode ficar vazio/);
  assert.match(m('A', ['só uma']).erros.join(), /pelo menos 2 alternativas/);
  assert.match(m('C', ['a', ' ', '', 'b']).erros.join(), /de A a B/, 'alternativas em branco não contam');
  assert.deepEqual(m('B', ['a', ' ', '', 'b']).erros, []);
  assert.match(m('A', ['1', '2', '3', '4', '5', '6']).erros.join(), /no máximo 5/);
  assert.deepEqual(m('A', [' x ', 'y']).questao.alternativas, ['x', 'y'], 'alternativas aparadas');
  const d = v({ tipo: 'discursiva', enunciado: ' Explique. ', resposta: ' porque sim ' });
  assert.deepEqual(d.erros, []);
  assert.deepEqual(d.questao, { enunciado: 'Explique.', resposta: 'porque sim' }, 'discursiva: sem alternativas nem letra');
  assert.equal(v({ tipo: 'discursiva', enunciado: 'x', resposta: '  ' }).erros.length, 1);
});

test('botões: executarNoBotao desabilita, ignora 2º clique e restaura (mesmo com erro)', async () => {
  const { executarNoBotao, ocupado } = await import('../public/js/ui.js');
  const novoBotao = (texto = 'Salvar') => ({ disabled: false, textContent: texto, dataset: {}, atributos: {}, setAttribute(k, v) { this.atributos[k] = v; }, removeAttribute(k) { delete this.atributos[k]; } });
  const b = novoBotao();
  let liberar;
  const espera = new Promise((r) => { liberar = r; });
  let chamadas = 0;
  const primeira = executarNoBotao(b, 'Salvando…', async () => { chamadas++; await espera; return 'ok'; });
  assert.equal(b.disabled, true);
  assert.equal(b.textContent, 'Salvando…');
  assert.equal(b.atributos['aria-busy'], 'true');
  assert.equal(await executarNoBotao(b, 'Salvando…', async () => { chamadas++; }), undefined, '2º clique é ignorado');
  liberar();
  assert.equal(await primeira, 'ok');
  assert.equal(chamadas, 1);
  assert.equal(b.disabled, false);
  assert.equal(b.textContent, 'Salvar');
  assert.equal(b.atributos['aria-busy'], undefined);
  assert.equal(b.dataset.ocupado, undefined);
  // erro: o botão volta ao normal e o erro sobe para quem chamou
  await assert.rejects(executarNoBotao(b, 'Salvando…', async () => { throw new Error('falhou'); }), /falhou/);
  assert.equal(b.disabled, false);
  assert.equal(b.textContent, 'Salvar');
  // sem texto de carregando o rótulo não é tocado (ex.: o ❤️ muda sozinho durante a ação)
  const c = novoBotao('🤍 3');
  await executarNoBotao(c, '', async () => { c.textContent = '❤️ 4'; });
  assert.equal(c.textContent, '❤️ 4');
  // ocupado(): manipulador de clique que pega o botão do evento
  const d = novoBotao('Criar');
  let rodou = false;
  await ocupado('Criando…', async (ev) => { rodou = ev.currentTarget === d && d.disabled; })({ currentTarget: d });
  assert.equal(rodou, true);
  assert.equal(d.disabled, false);
  assert.equal(await executarNoBotao(null, 'x', async () => 7), 7, 'sem botão: só executa');
});

test('janelas: pilha com Esc só na do topo', async () => {
  const { criarPilha } = await import('../public/js/ui.js');
  const p = criarPilha();
  const a = { nome: 'a' };
  const b = { nome: 'b' };
  p.empilhar(a);
  p.empilhar(b);
  assert.equal(p.topo(), b);
  assert.equal(p.tamanho, 2);
  assert.equal(p.remover(b), true);
  assert.equal(p.remover(b), false, 'remover duas vezes é inofensivo');
  assert.equal(p.topo(), a);
  p.remover(a);
  assert.equal(p.tamanho, 0);
  assert.equal(p.topo(), undefined);
});

test('arquivos: nome seguro de download e slides guardados por aula', async () => {
  const { nomeDeArquivoSeguro, guardarSlides, lerSlides, CHAVE_ULTIMOS_SLIDES } = await import('../public/core/arquivos.js');
  assert.equal(nomeDeArquivoSeguro('QR - Função afim: 1º/2º ano?', 'png'), 'QR - Função afim 1º2º ano.png');
  assert.equal(nomeDeArquivoSeguro('  ..  ', '.png'), 'Proff.png', 'vazio vira "Proff"');
  assert.equal(nomeDeArquivoSeguro('a<b>c|d"e\\f*g\nh', 'png'), 'abcdefg h.png');
  assert.equal(nomeDeArquivoSeguro('x'.repeat(200)).length, 80);
  assert.equal(nomeDeArquivoSeguro(null), 'Proff');
  const memoria = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), chaves: () => [...m.keys()] }; };
  const arm = memoria();
  guardarSlides(arm, 'aula-1', { titulo: 'Um' });
  guardarSlides(arm, 'aula-2', { titulo: 'Dois' });
  assert.equal(lerSlides(arm, '?aula=aula-1').slides.titulo, 'Um', 'cada aula com o seu');
  assert.equal(lerSlides(arm, '?aula=aula-2').slides.titulo, 'Dois');
  assert.equal(lerSlides(arm, '').slides.titulo, 'Dois', 'sem ?aula: a última');
  assert.equal(lerSlides(arm, '?aula=inexistente').slides.titulo, 'Dois', 'aula sem dados: cai na última');
  assert.ok(arm.chaves().includes(CHAVE_ULTIMOS_SLIDES));
  for (let i = 3; i <= 9; i++) guardarSlides(arm, `aula-${i}`, { titulo: `N${i}` });
  assert.equal(arm.chaves().filter((k) => k.startsWith('proff:slides:')).length, 5, 'guarda só as 5 mais recentes');
  assert.equal(lerSlides(arm, '?aula=aula-9').slides.titulo, 'N9');
  assert.equal(lerSlides(memoria(), '?aula=x'), null);
  // armazenamento com JSON quebrado não derruba
  const ruim = memoria();
  ruim.setItem(CHAVE_ULTIMOS_SLIDES, '{quebrado');
  assert.equal(lerSlides(ruim, ''), null);
});

test('assíncrono: só a requisição mais recente vale, campos só com espaços e controle de erros do polling', async () => {
  const { criarContadorDeRequisicoes, preenchido, criarControleDeErros, estagioDaTarefa } = await import('../public/core/assincrono.js');
  const c = criarContadorDeRequisicoes();
  const a = c.proxima();
  const b = c.proxima();
  assert.equal(c.vigente(a), false, 'a resposta da escolha anterior é ignorada');
  assert.equal(c.vigente(b), true);
  assert.equal(preenchido('   '), false);
  assert.equal(preenchido('\n\t'), false);
  assert.equal(preenchido(' a '), true);
  assert.equal(preenchido(null), false);
  const e = criarControleDeErros();
  assert.deepEqual(e.falha(new TypeError('Failed to fetch')), { avisar: true, parar: false }, '1ª queda de rede avisa');
  assert.deepEqual(e.falha(new TypeError('Failed to fetch')), { avisar: false, parar: false }, 'as próximas não repetem o aviso');
  assert.deepEqual(e.falha(Object.assign(new Error('Erro 502'), { status: 502 })), { avisar: false, parar: false });
  assert.deepEqual(e.sucesso(), { voltou: true }, 'voltou a responder');
  assert.deepEqual(e.sucesso(), { voltou: false });
  assert.deepEqual(e.falha(new Error('x')), { avisar: true, parar: false }, 'nova queda avisa de novo');
  assert.deepEqual(criarControleDeErros().falha(Object.assign(new Error('sessão'), { status: 401 })), { avisar: true, parar: true });
  assert.deepEqual(criarControleDeErros().falha(Object.assign(new Error('sumiu'), { status: 404 })), { avisar: true, parar: true });
  // estágio: muda quando a etapa em andamento muda
  const t1 = { status: 'rodando', etapas: [{ id: 'sequencia', situacao: 'gerando' }, { id: 'planejamento', situacao: 'aguardando' }] };
  const t2 = { status: 'rodando', etapas: [{ id: 'sequencia', situacao: 'pronto' }, { id: 'planejamento', situacao: 'gerando' }] };
  assert.notEqual(estagioDaTarefa(t1), estagioDaTarefa(t2));
  assert.equal(estagioDaTarefa(t1), estagioDaTarefa({ ...t1, etapas: [{ id: 'sequencia', situacao: 'gerando', detalhe: 'x' }, t1.etapas[1]] }), 'detalhe de texto não muda o estágio');
  assert.equal(estagioDaTarefa(undefined), 'undefined:-:0');
});

test('aula interativa: número digitado, retorno do desafio, pares, chave do progresso e gráfico vazio', async () => {
  const j = await import('../public/core/jogos.js');
  assert.equal(j.lerNumeroDigitado('12,5'), 12.5);
  assert.equal(j.lerNumeroDigitado('12.5'), 12.5);
  assert.equal(j.lerNumeroDigitado(' R$ 1.250,50 '), 1250.5);
  assert.equal(j.lerNumeroDigitado('1 250'), 1250);
  assert.equal(j.lerNumeroDigitado('-3'), -3);
  assert.ok(Number.isNaN(j.lerNumeroDigitado('')), 'vazio não é zero');
  assert.ok(Number.isNaN(j.lerNumeroDigitado('   ')));
  assert.ok(Number.isNaN(j.lerNumeroDigitado('abc')));
  assert.ok(Number.isNaN(j.lerNumeroDigitado('12 m')), 'unidade junto não vale');
  assert.ok(Number.isNaN(j.lerNumeroDigitado('1,2,3')));
  assert.match(j.mensagemDeEntradaInvalida(''), /Digite um número/);
  assert.match(j.mensagemDeEntradaInvalida('abc'), /Não entendi.*12,5/);
  assert.equal(j.mensagemDeEntradaInvalida('7'), '');
  // pontuação: o ponto só vale no acerto de primeira, e a mensagem diz isso
  assert.equal(j.pontuaNoDesafio(true, 1), true);
  assert.equal(j.pontuaNoDesafio(true, 2), false);
  assert.equal(j.pontuaNoDesafio(false, 1), false);
  const r1 = j.retornoDoDesafio({ acertou: true, tentativas: 1, resposta: '12,5' });
  assert.deepEqual([r1.tipo, r1.encerrado], ['ok', true]);
  assert.match(r1.texto, /Ponto garantido/);
  const erro1 = j.retornoDoDesafio({ acertou: false, tentativas: 1, resposta: '12,5' });
  assert.equal(erro1.encerrado, false);
  assert.match(erro1.texto, /mais 1 tentativa,.*só vale para quem acerta de primeira/);
  const acerto2 = j.retornoDoDesafio({ acertou: true, tentativas: 2, resposta: '12,5' });
  assert.match(acerto2.texto, /Sem ponto desta vez/);
  const fim = j.retornoDoDesafio({ acertou: false, tentativas: 2, resposta: '12,5' });
  assert.deepEqual([fim.tipo, fim.encerrado], ['nao', true]);
  assert.match(fim.texto, /A resposta é 12,5/);
  // pares: erros por termo da esquerda
  const pares = j.criarRastreadorDePares();
  pares.errar('0');
  pares.errar('0');
  assert.equal(pares.errosDo('1'), 0, 'outro termo não herda os erros');
  assert.equal(pares.acertar('1'), true, 'par 1 acertado de primeira');
  assert.equal(pares.acertar('0'), false, 'par 0 teve erros');
  assert.equal(pares.errosDo('0'), 0, 'zerado depois do acerto');
  // chave do progresso: o link distingue aulas de mesmo título e dia
  const a = { meta: { titulo: 'Função afim', gerado_em: '2026-12-12' }, envio: { url: '/v1/publica/abc123/resultado' } };
  const b = { meta: { titulo: 'Função afim', gerado_em: '2026-12-12' }, envio: { url: '/v1/publica/xyz789/resultado' } };
  assert.notEqual(j.chaveDoProgresso(a), j.chaveDoProgresso(b));
  assert.equal(j.chaveDoProgresso({ meta: { titulo: 'Função afim', gerado_em: '2026-12-12' } }), 'proff-aula:Função afim:2026-12-12', 'sem link: título e data');
  assert.equal(j.chaveDoProgresso({}), 'proff-aula:aula:');
  // gráfico
  assert.equal(j.limitesDoGrafico([], undefined), null);
  assert.equal(j.limitesDoGrafico([NaN], []), null);
  assert.deepEqual(j.limitesDoGrafico([3, 8], [10]), { max: 10, min: 0, faixa: 10 });
  assert.deepEqual(j.limitesDoGrafico([0, 0]), { max: 0, min: 0, faixa: 1 }, 'faixa nunca é zero');
  // a página do aluno embute essas regras (sem "export") antes do runtime
  const { montarPaginaInterativa } = await import('../public/interativa/montar.js');
  const { readFile } = await import('node:fs/promises');
  const html = await montarPaginaInterativa({ meta: { titulo: 'T' }, secoes: [], jogos: { quiz: [], verdadeiro_falso: [], pares: [], desafios: [] } },
    { lerArquivo: (c) => readFile(new URL(`../public/interativa/${c}`, import.meta.url), 'utf8') });
  assert.match(html, /function lerNumeroDigitado\(/);
  assert.match(html, /function chaveDoProgresso\(/);
  assert.ok(!/^export /m.test(html), 'nenhum export solto dentro do <script>');
  assert.ok(html.indexOf('function limitesDoGrafico') < html.indexOf('chaveDoProgresso(DADOS)'), 'regras vêm antes do runtime');
});

test('mudar o gabarito: lista o que será apagado (versões A/B e correção em lote) para avisar o professor', async () => {
  const { perdasAoMudarGabarito } = await import('../public/core/correcao.js');
  assert.deepEqual(perdasAoMudarGabarito({}), []);
  assert.deepEqual(perdasAoMudarGabarito(undefined), []);
  assert.deepEqual(perdasAoMudarGabarito({ versoes: { A: [], B: [] } }), ['as versões A e B']);
  assert.deepEqual(perdasAoMudarGabarito({ correcao: { alunos: [{ nome: 'Ana' }] } }), ['a correção em lote']);
  assert.deepEqual(perdasAoMudarGabarito({ correcao: { alunos: [] } }), [], 'correção vazia não conta');
  assert.deepEqual(perdasAoMudarGabarito({ correcao: null, versoes: null }), []);
  assert.deepEqual(perdasAoMudarGabarito({ versoes: { A: [] }, correcao: { alunos: [{}] } }), ['as versões A e B', 'a correção em lote']);
});

test('assunto x BNCC da série: relação por radical de 4 letras e aviso só no Fundamental 2 (fora do Inglês)', async () => {
  const { habilidadesDe, relacaoDoAssunto, avisarAssuntoForaDaSerie } = await import('../public/core/bncc.js');
  const r = (materia, serie, assunto) => relacaoDoAssunto(habilidadesDe({ materia, serie }), assunto);
  // casa singular e plural ("função" x "funções") e não casa o que a série não trabalha
  assert.ok(r('matematica', 1, 'Função afim').pontos > 0);
  assert.ok(r('historia', 7, 'Grandes navegações').pontos > 0);
  assert.ok(r('historia', 7, 'Grandes navegações').codigos.includes('EF07HI06'));
  assert.equal(r('ciencias', 8, 'Densidade e flutuação').pontos, 0);
  assert.equal(r('historia', 6, 'Revolução Francesa').pontos, 0);
  assert.deepEqual(r('ciencias', 8, 'aula de'), { pontos: null, codigos: [] }, 'sem palavra útil: nada a dizer');
  assert.ok(r('ciencias', 8, 'x').pontos === null);
  // quando avisar
  const nada = { pontos: 0, codigos: [] };
  assert.equal(avisarAssuntoForaDaSerie({ etapa: 'fundamental', materia: 'ciencias', relacao: nada }), true);
  assert.equal(avisarAssuntoForaDaSerie({ etapa: 'medio', materia: 'fisica', relacao: nada }), false, 'BNCC do Médio é genérica: sem aviso');
  assert.equal(avisarAssuntoForaDaSerie({ etapa: 'fundamental', materia: 'lingua_inglesa', relacao: nada }), false, 'assunto em inglês');
  assert.equal(avisarAssuntoForaDaSerie({ etapa: 'fundamental', materia: 'ciencias', relacao: { pontos: 2 } }), false);
  assert.equal(avisarAssuntoForaDaSerie({ etapa: 'fundamental', materia: 'ciencias', relacao: { pontos: null } }), false);
  // alarme falso baixo: os assuntos sugeridos do próprio app no Fundamental 2 (fora do Inglês) quase sempre combinam
  const { assuntosSugeridos } = await import('../public/core/assuntos.js');
  const { MATERIAS } = await import('../public/core/catalogo.js');
  let total = 0;
  let falsos = 0;
  for (const m of MATERIAS.filter((x) => x.etapas.includes('fundamental') && x.id !== 'lingua_inglesa')) {
    for (const s of [6, 7, 8, 9]) {
      for (const a of assuntosSugeridos(m.id, s)) {
        total++;
        if (avisarAssuntoForaDaSerie({ etapa: 'fundamental', materia: m.id, relacao: r(m.id, s, a) })) falsos++;
      }
    }
  }
  assert.ok(falsos / total < 0.03, `alarmes falsos: ${falsos} de ${total}`);
});

test('.pptx de verdade (pptxgenjs 3.12.0, mesma versão da CDN): capa com matéria e série reais, π só em Matemática e nº de slides', async () => {
  const { createRequire } = await import('node:module');
  const { inflateRawSync } = await import('node:zlib');
  const PptxGenJS = createRequire(import.meta.url)('pptxgenjs');
  const { exportarPptx } = await import('../public/pptx.js');
  const { montarApresentacao } = await import('../public/core/estrutura.js');

  /** Arquivos do ZIP pelo diretório central: { nome: texto }. */
  const lerZip = (buf) => {
    const arquivos = {};
    let fim = buf.length - 22;
    while (buf.readUInt32LE(fim) !== 0x06054b50) fim--;
    let pos = buf.readUInt32LE(fim + 16);
    for (let i = 0; i < buf.readUInt16LE(fim + 10); i++) {
      const metodo = buf.readUInt16LE(pos + 10);
      const tam = buf.readUInt32LE(pos + 20);
      const nomeLen = buf.readUInt16LE(pos + 28);
      const nome = buf.toString('utf8', pos + 46, pos + 46 + nomeLen);
      const local = buf.readUInt32LE(pos + 42);
      const inicio = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const dados = buf.subarray(inicio, inicio + tam);
      if (!nome.endsWith('/')) arquivos[nome] = (metodo === 8 ? inflateRawSync(dados) : dados).toString('utf8');
      pos += 46 + nomeLen + buf.readUInt16LE(pos + 30) + buf.readUInt16LE(pos + 32);
    }
    return arquivos;
  };
  const gerar = async (entrada, secoes) => {
    const deck = montarApresentacao({ titulo: `Aula de ${entrada.assunto}`, objetivos: ['Aprender'] }, secoes, entrada);
    let nome = '';
    const buffer = await exportarPptx(deck, entrada, {
      Biblioteca: PptxGenJS,
      salvar: (pptx, arquivo) => { nome = arquivo; return pptx.write({ outputType: 'nodebuffer' }); },
    });
    const zip = lerZip(buffer);
    const slides = Object.keys(zip).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n));
    // slide 1 = capa
    return { deck, nome, slides, capa: zip['ppt/slides/slide1.xml'] };
  };
  const conteudo = (secao, titulo) => ({ tipo: 'conteudo', secao, titulo, topicos: ['um tópico', 'outro tópico'] });

  const historia = await gerar({ materia: 'historia', serie: '7', etapa: 'fundamental', assunto: 'Grandes navegações' }, {
    introducao: [conteudo('introducao', 'De onde vêm as especiarias?')],
    teoria: [conteudo('teoria', 'As viagens')],
    aplicacoes: [{ tipo: 'exemplo', secao: 'aplicacoes', titulo: 'Fonte', enunciado: 'Carta de Caminha', passos: ['Quem escreve?'], resposta: 'Um escrivão' }],
    pratica: [{ tipo: 'exercicio', secao: 'pratica', titulo: 'Debate', enunciado: 'Descobrimento ou encontro?', resposta: 'Pontos esperados' }],
  });
  assert.match(historia.capa, /HISTÓRIA · 7º ANO DO ENSINO FUNDAMENTAL/);
  assert.ok(!historia.capa.includes('π'), 'sem π fora de Matemática');
  assert.ok(!/MATEMÁTICA/.test(historia.capa));
  // capa + 4 divisores + 2 conteúdos + 1 exemplo + exercício (2 slides: pergunta e resposta) + resumo = 11
  const esperado = historia.deck.slides.reduce((n, s) => n + (s.tipo === 'exercicio' ? 2 : 1), 0);
  assert.equal(esperado, 11);
  assert.equal(historia.slides.length, esperado);
  assert.equal(historia.nome, 'Proff - Grandes navegações - 7º ano.pptx');

  const avisos = console.warn;
  console.warn = () => {}; // sem MathJax no Node, a fórmula vira texto (o próprio pptx.js avisa)
  try {
    const mat = await gerar({ materia: 'matematica', serie: '1', etapa: 'medio', assunto: 'Função afim' }, {
      teoria: [conteudo('teoria', 'Ideia')],
      formulas: [{ ...conteudo('formulas', 'Lei de formação'), formula: 'f(x) = ax + b' }],
    });
    assert.match(mat.capa, /MATEMÁTICA · 1ª SÉRIE DO ENSINO MÉDIO/);
    assert.ok(mat.capa.includes('π'), 'π na capa de Matemática');
    assert.equal(mat.slides.length, mat.deck.slides.length);
  } finally {
    console.warn = avisos;
  }
});

test('Redação: a instrução do ENEM entra só com as partes que faltam (sem duplicar o que a IA escreveu)', async () => {
  const { instrucaoQueFalta, prepararRedacao } = await import('../public/core/validadores.js');
  const completa = 'Redija um texto dissertativo-argumentativo de 8 a 30 linhas, defendendo um ponto de vista, com proposta de intervenção que respeite os direitos humanos. Não copie os textos motivadores.';
  assert.equal(instrucaoQueFalta(completa), '', 'nada falta');
  const parcial = instrucaoQueFalta('Tema: leitura. Texto I: a. Texto II: b. Com base nos textos, redija um texto dissertativo-argumentativo.');
  assert.ok(!/dissertativo-argumentativo/.test(parcial), 'o tipo textual já estava: não repete');
  assert.match(parcial, /8 a 30 linhas/);
  assert.match(parcial, /proposta de intervenção/);
  assert.match(parcial, /direitos humanos/);
  assert.match(parcial, /Não copie/);
  // idempotente: preparar duas vezes não acrescenta de novo
  const q = { numero: 1, tipo: 'discursiva', enunciado: 'Tema: leitura. Texto I: a. Texto II: b. Redija um texto dissertativo-argumentativo.', alternativas: [], resposta: '', resolucao: [] };
  prepararRedacao([q]);
  const depois = q.enunciado;
  prepararRedacao([q]);
  assert.equal(q.enunciado, depois);
  assert.equal((q.enunciado.match(/dissertativo-argumentativo/gi) || []).length, 1);
  assert.equal((q.enunciado.match(/Instruções:/g) || []).length, 1);
  // enunciado vazio: recebe a instrução inteira
  assert.equal(instrucaoQueFalta('').split('. ').length >= 6, true);
});

test('modo Apresentar: navegação, posição no endereço, teclas, deslize e escala do palco', async () => {
  const a = await import('../public/core/apresentacao.js');
  assert.equal(a.indiceDoHash('#5', 17), 4);
  assert.equal(a.indiceDoHash('#/5', 17), 4, 'aceita o formato antigo do Reveal (#/5)');
  assert.equal(a.indiceDoHash('#99', 17), 16, 'passou do fim: último');
  assert.equal(a.indiceDoHash('', 17), 0);
  assert.equal(a.indiceDoHash('#abc', 17), 0);
  assert.equal(a.indiceDoHash('#0', 17), 0);
  assert.equal(a.hashDoIndice(4), '#5');
  assert.equal(a.navegar(0, 17, 'anterior'), 0, 'não passa do começo');
  assert.equal(a.navegar(16, 17, 'proximo'), 16, 'não passa do fim');
  assert.equal(a.navegar(3, 17, 'proximo'), 4);
  assert.equal(a.navegar(3, 17, 'ultimo'), 16);
  assert.equal(a.navegar(3, 17, 'primeiro'), 0);
  assert.equal(a.navegar(0, 0, 'proximo'), 0, 'sem slides');
  assert.equal(a.acaoDaTecla('ArrowRight'), 'proximo');
  assert.equal(a.acaoDaTecla(' '), 'proximo');
  assert.equal(a.acaoDaTecla('PageUp'), 'anterior');
  assert.equal(a.acaoDaTecla('s'), 'anotacoes');
  assert.equal(a.acaoDaTecla('F'), 'tela-cheia');
  assert.equal(a.acaoDaTecla('x'), null);
  assert.equal(a.contador(2, 17), '3 / 17');
  assert.equal(a.contador(0, 0), '0 / 0');
  assert.equal(a.acaoDoDeslize(-120, 10), 'proximo');
  assert.equal(a.acaoDoDeslize(120, 10), 'anterior');
  assert.equal(a.acaoDoDeslize(30, 0), null, 'toque curto não muda de slide');
  assert.equal(a.acaoDoDeslize(80, 200), null, 'rolagem vertical não muda de slide');
  assert.equal(a.escalaDoPalco(1280, 720), 1);
  assert.equal(a.escalaDoPalco(640, 720), 0.5, 'limitado pela largura');
  assert.equal(a.escalaDoPalco(1920, 360), 0.5, 'limitado pela altura');
  assert.equal(a.escalaDoPalco(0, 0), 1);
});

test('slides.html não depende do Reveal.js nem de CDN para apresentar', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../public/slides.html', import.meta.url), 'utf8');
  assert.ok(!/reveal/i.test(html.replace(/sem Reveal\.js/g, '')), 'sem Reveal');
  assert.match(html, /core\/apresentacao\.js\?v=__VERSAO__/);
  for (const id of ['anterior', 'proximo', 'contador', 'sair', 'botao-anotacoes']) assert.match(html, new RegExp(`id="${id}"`));
  const css = await readFile(new URL('../public/slides.css', import.meta.url), 'utf8');
  assert.match(css, /section\.slide-capa \{ background: var\(--azul\)/, 'fundo escuro da capa vem do CSS');
  assert.match(css, /section\.slide-secao \{ background: #163a5c/);
  assert.ok(!/--suave: #5b6876/.test(css), 'cinza com contraste abaixo de 7:1 trocado');
});

test('revisão de conteúdo: ano de publicação não é erro de data, anacronismos e achados da 2ª revisão nos slides', async () => {
  const v = await import('../public/core/validadores.js');
  // falso positivo da avaliação real: ano da publicação do atlas lido como data do fato
  const fonte = 'Mapa das rotas comerciais atlânticas do século XV (Instituto de Geografia da USP, Atlas Histórico, 2020).';
  assert.deepEqual(v.problemasDeDatas(fonte), [], 'citação "(…, 2020)" não é data do fato');
  assert.equal(v.problemasDeDatas('No século XV, em 2020, algo aconteceu.').length, 1, 'fora de citação continua sendo apontado');
  assert.deepEqual(v.avisosDoPlano('historia', { titulo: 'Rotas', etapas: [] }, { fontes: [{ descricao: 'Mapa do século XV', referencia: 'Atlas Histórico, 2020' }] }), []);
  // anacronismos: só em período pré-industrial, e não quando o texto compara com hoje
  const feudal = 'Transição do feudalismo ao capitalismo';
  assert.deepEqual(v.anacronismosPossiveis('A acumulação gera mercado de ações e investidores lucram sem produzir.', feudal), ['mercado de ações', 'investidores']);
  assert.deepEqual(v.anacronismosPossiveis('Hoje, o mercado de ações é diferente do comércio feudal.', feudal), [], 'comparação explícita com o presente');
  assert.deepEqual(v.anacronismosPossiveis('Investidores compram ações.', 'Crise de 2008'), [], 'período contemporâneo: não aponta');
  assert.deepEqual(v.avisosDoPlano('historia', { titulo: 'Feudalismo', etapas: [{ descricao: 'Discutir como investidores agiam no feudalismo.' }] }, {}).length, 1);
  // achados da IA: slide existente, sem repetição, textos curtos
  const achados = v.validarRevisaoFactual({ achados: [
    { slide: 6, trecho: 'população cresce', problema: 'No século XIV a população caiu.', correcao: 'Diga que caiu.' },
    { slide: 6, trecho: 'x', problema: 'No século XIV a população caiu.', correcao: '' },
    { slide: 99, trecho: 'x', problema: 'slide inexistente' },
    { slide: 2, trecho: 'x', problema: '' },
  ] }, 10);
  assert.deepEqual(achados.map((a) => a.slide), [5], 'numeração humana (6) vira índice 5; duplicado e inválidos saem');
  assert.deepEqual(v.validarRevisaoFactual(null, 10), []);
  // marcação nos slides: capa e divisor nunca; código + IA juntos; slide limpo perde a marca antiga
  const deck = { slides: [
    { tipo: 'capa', titulo: feudal }, { tipo: 'secao', titulo: 'Contexto' },
    { tipo: 'conteudo', titulo: 'Acumulação', topicos: ['A acumulação gera mercado de ações'] },
    { tipo: 'conteudo', titulo: 'População', topicos: ['A população cresce no século XIV'] },
    { tipo: 'conteudo', titulo: 'Ok', topicos: ['Comércio nas cidades'], revisao: [{ problema: 'antigo' }] },
  ] };
  const total = v.marcarRevisaoNosSlides(deck, { achados: [{ slide: 3, trecho: 'cresce', problema: 'No século XIV a população caiu.', correcao: 'Caiu.' }], contexto: feudal, materia: 'historia' });
  assert.equal(total, 2);
  assert.match(deck.slides[2].revisao[0].problema, /anacronismo.*mercado de ações/);
  assert.equal(deck.slides[3].revisao[0].origem, 'ia');
  assert.equal(deck.slides[4].revisao, undefined, 'marca antiga some quando não há mais problema');
  assert.equal(deck.slides[0].revisao, undefined);
});

test('revisarSlides: usa outro provedor, marca os slides e não derruba a geração se a revisão falhar', async () => {
  const { revisarSlides } = await import('../public/core/gerador.js');
  const deck = () => ({ slides: [{ tipo: 'capa', titulo: 'T' }, { tipo: 'conteudo', titulo: 'População', topicos: ['A população cresce no século XIV'] }] });
  const pedidos = [];
  const llm = { gerarJSON: async (p) => { pedidos.push(p); return { dados: { achados: [{ slide: 2, trecho: 'cresce', problema: 'Caiu no século XIV.', correcao: 'Caiu.' }] }, provedor: 'gemini' }; } };
  const d1 = deck();
  const r = await revisarSlides(llm, { materia: 'historia', serie: '2', assunto: 'Transição do feudalismo' }, d1, { titulo: 'Feudalismo' });
  assert.equal(r.total, 1);
  assert.equal(pedidos[0].comecarPor, 1, 'outro provedor revisa');
  assert.equal(pedidos[0].tarefa, 'revisao-factual');
  assert.match(pedidos[0].usuario, /anacronismos/);
  assert.equal(d1.slides[1].revisao[0].problema, 'Caiu no século XIV.');
  const avisar = console.warn;
  console.warn = () => {};
  try {
    const d2 = deck();
    const falhou = await revisarSlides({ gerarJSON: async () => { throw new Error('fora do ar'); } }, { materia: 'historia', serie: '2', assunto: 'x' }, d2, {});
    assert.equal(falhou.provedor, 'código', 'sem IA, fica a checagem por código');
    assert.equal(falhou.total, 0);
  } finally {
    console.warn = avisar;
  }
});

test('listas leves: selos da aula pelos campos resumidos do JSON (sem baixar o estado) e campos de consulta', async () => {
  const { resumoAula, CAMPOS_RESUMO_ESTADO } = await import('../lib/db.js');
  // Supabase: só os caminhos resumidos chegam
  const linha = { id: 'a', titulo: 'T', r_plano: 'Problematização', r_slides: 'capa', r_prova: null, r_quiz: null, r_vf: 'true' };
  const r = resumoAula(linha);
  assert.deepEqual(r.tem, { plano: true, slides: true, prova: false, interativa: true });
  assert.ok(!('r_plano' in r) && !('r_vf' in r), 'campos auxiliares não vazam para a API');
  assert.equal(r.estado, undefined);
  // memória: continua usando o estado
  assert.deepEqual(resumoAula({ id: 'b', estado: { plano: {}, slides: { slides: [] }, prova: {}, interativa: {} } }).tem, { plano: true, slides: false, prova: true, interativa: false });
  // os caminhos pedem só um valor pequeno de cada parte (nunca a coluna `estado` inteira)
  assert.ok(!/(^|,\s*)estado(\s*,|$)/.test(CAMPOS_RESUMO_ESTADO));
  for (const c of CAMPOS_RESUMO_ESTADO.split(', ')) assert.match(c, /^r_\w+:estado->[\w\->]+->>\w+$/, c);
});

test('progresso da geração: etapa atual, fração e tempo estimado pela média das etapas', async () => {
  const { progressoDaTarefa } = await import('../public/core/assincrono.js');
  const agora = Date.parse('2026-12-12T12:00:00Z');
  const tarefa = (feitas, total, segundos, erro = 0) => ({
    criado_em: new Date(agora - segundos * 1000).toISOString(),
    etapas: Array.from({ length: total }, (_, i) => ({ situacao: i < feitas ? 'pronto' : i < feitas + erro ? 'erro' : 'aguardando' })),
  });
  const inicio = progressoDaTarefa(tarefa(0, 10, 1), agora);
  assert.equal(inicio.texto, 'Etapa 1 de 10 · faltam cerca de 4 min', 'sem histórico: 25 s por etapa');
  const meio = progressoDaTarefa(tarefa(4, 10, 100), agora);
  assert.equal(meio.restanteSeg, 150, '25 s de média x 6 etapas');
  assert.equal(meio.fracao, 0.4);
  assert.match(progressoDaTarefa(tarefa(9, 10, 180), agora).texto, /falta menos de 1 min$/);
  assert.equal(progressoDaTarefa(tarefa(10, 10, 200), agora).texto, 'Etapa 10 de 10', 'concluída: sem estimativa');
  assert.equal(progressoDaTarefa(tarefa(3, 5, 30, 1), agora).feitas, 4, 'etapa com erro conta como concluída');
  assert.equal(progressoDaTarefa({}, agora).texto, '');
  assert.equal(progressoDaTarefa(tarefa(2, 4, 2), agora).restanteSeg, 6, 'média mínima de 3 s por etapa');
});

test('texto: contagem e plural concordam com o número ("1 criada", "2 criadas")', async () => {
  const { contagem, plural } = await import('../public/core/texto.js');
  assert.equal(contagem(1, 'criada'), '1 criada');
  assert.equal(contagem(2, 'criada'), '2 criadas');
  assert.equal(contagem(0, 'aula'), '0 aulas');
  assert.equal(contagem(1, 'aluno corrigido', 'alunos corrigidos'), '1 aluno corrigido');
  assert.equal(plural(1, 'envio'), 'envio');
  assert.equal(plural(3, 'envio'), 'envios');
  assert.equal(plural('1', 'detalhado'), 'detalhado');
});

test('topo discreto: selo de uso só quando a cota está acabando; botões de ícone com nome acessível', async () => {
  const { seloDeUso } = await import('../public/core/texto.js');
  assert.equal(seloDeUso({ restantes: 364, limite: 400 }).mostrar, false, 'cota folgada: nada no topo');
  assert.equal(seloDeUso({ restantes: 61, limite: 400 }).mostrar, false);
  const pouco = seloDeUso({ restantes: 45, limite: 400 });
  assert.deepEqual([pouco.mostrar, pouco.alerta], [true, true]);
  assert.equal(pouco.texto, 'Restam cerca de 4 gerações hoje');
  assert.equal(seloDeUso({ restantes: 5, limite: 400 }).texto, 'Restam cerca de 1 geração hoje');
  assert.match(seloDeUso({ restantes: 0, limite: 400 }).texto, /atingido/);
  const { rotular } = await import('../public/js/ui.js');
  const atributos = {};
  const b = rotular({ setAttribute: (k, v) => { atributos[k] = v; } }, 'Editar slide 3');
  assert.equal(atributos['aria-label'], 'Editar slide 3');
  assert.equal(b.title, 'Editar slide 3');
  assert.equal(atributos['aria-pressed'], undefined, 'sem estado: não é botão de alternar');
  const at2 = {};
  rotular({ setAttribute: (k, v) => { at2[k] = v; } }, 'Gostei deste conteúdo', true);
  assert.equal(at2['aria-pressed'], 'true');
});
