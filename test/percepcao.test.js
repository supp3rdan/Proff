// Percepção de velocidade: regras puras por trás de progresso com prazo, interface otimista, campos e padrões.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimarEspera, progressoDaTarefa } from '../public/core/assincrono.js';

test('espera com prazo: a contagem só diminui e, se estourar, a frase muda em vez de parar no zero', () => {
  const em = (desdeUltima) => estimarEspera({ segPorParte: 20, desdeUltima });
  assert.equal(em(0).texto, 'faltam cerca de 20\u00a0s');
  assert.equal(em(12).texto, 'faltam cerca de 10\u00a0s');
  assert.deepEqual([em(20).estourou, em(20).restanteSeg], [true, 0]);
  assert.match(em(90).texto, /demorando mais que o normal/);
  assert.equal(estimarEspera({ feitas: 3, total: 3 }).texto, '', 'terminou: sem estimativa');
  assert.equal(estimarEspera({ feitas: 2, total: 4, ateUltima: 120, desdeUltima: 10 }).texto, 'faltam cerca de 2\u00a0min');
});

test('progresso da tarefa: etapa demorada não faz a estimativa crescer', () => {
  const zero = Date.parse('2026-12-30T12:00:00Z');
  const iso = (s) => new Date(zero + s * 1000).toISOString();
  const tarefa = { criado_em: iso(0), atualizado_em: iso(40), etapas: ['pronto', 'pronto', 'gerando', 'aguardando'].map((situacao) => ({ situacao })) };
  const falta = [40, 50, 60, 75].map((s) => progressoDaTarefa(tarefa, zero + s * 1000).restanteSeg);
  assert.deepEqual(falta, [40, 30, 20, 5]);
  assert.match(progressoDaTarefa(tarefa, zero + 200000).texto, /^Etapa 3 de 4 · está demorando mais/);
});

test('Lei de Postel: aceita qualquer formato e envia um só', async () => {
  const c = await import('../public/core/campos.js');
  assert.equal(c.normalizarEmail(' mailto:Ana.Silva@Escola.com; '), 'ana.silva@escola.com');
  assert.equal(c.normalizarEmail('<ana@escola.com>'), 'ana@escola.com');
  for (const v of ['ef07hi06', 'EF07 HI06', ' ef 07-hi.06 ']) assert.equal(c.normalizarCodigoBncc(v), 'EF07HI06');
  assert.equal(c.semAcento('  Grandes   NAVEGAÇÕES '), 'grandes navegacoes');
  assert.deepEqual(['8', ' 8 aulas', '2.026', '2026'].map(c.lerInteiro), [8, 8, 2026, 2026]);
  for (const v of ['', 'oito', '7,5', '2 a 5', '1.5']) assert.ok(Number.isNaN(c.lerInteiro(v)), v);
});

test('data: formata enquanto digita sem estragar texto livre nem data impossível', async () => {
  const { formatarDataDigitada: digitar, normalizarData: sair } = await import('../public/core/campos.js');
  const passos = [];
  let campo = '';
  for (const tecla of '30122026') { campo = digitar(campo + tecla); passos.push(campo); }
  assert.deepEqual(passos, ['3', '30', '30/1', '30/12', '30/12/2', '30/12/20', '30/12/202', '30/12/2026']);
  for (const v of ['30122026', '30-12-26', '30.12.2026', '2026-12-30', ' 30/12/2026 ']) assert.equal(sair(v), '30/12/2026', v);
  assert.equal(sair('1/2/26'), '01/02/2026');
  for (const v of ['', '___/___/___', 'março de 2026', '31/02/2026']) assert.equal(sair(v), v);
});

test('regras de campo: mensagem específica, ou vazio quando está certo', async () => {
  const c = await import('../public/core/campos.js');
  assert.equal(c.regraEmail(''), 'Informe o e-mail.');
  assert.match(c.regraEmail('ana@escola'), /falta algo/);
  assert.equal(c.regraEmail(' Ana@Escola.com '), '');
  assert.match(c.regraSenha('12345'), /6 caracteres/);
  assert.equal(c.regraSenha('      '), '', 'espaço faz parte da senha');
  const aulas = c.regraInteiro(2, 20, 'de 2 a 20');
  assert.deepEqual(['8 aulas', '1', '21', '', 'x'].map(aulas), ['', 'de 2 a 20', 'de 2 a 20', 'de 2 a 20', 'de 2 a 20']);
  assert.equal(c.regraTexto('Informe.')('   '), 'Informe.');
});

test('interface otimista: mostra na hora, envia só a última escolha e desfaz se falhar', async () => {
  const { criarOtimista } = await import('../public/core/assincrono.js');
  const tela = [];
  const enviados = [];
  let responder;
  const o = criarOtimista({ inicial: 'a', mostrar: (v) => tela.push(v), enviar: (v) => { enviados.push(v); return new Promise((ok, falha) => { responder = { ok: () => ok(v), falha }; }); } });
  const fim = o.definir('b');
  assert.deepEqual(tela, ['b'], 'aparece antes da resposta');
  o.definir('c');
  o.definir('d');
  assert.deepEqual(enviados, ['b'], 'um pedido por vez');
  responder.ok();
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(enviados, ['b', 'd'], 'pula a escolha do meio');
  responder.ok();
  await fim;
  assert.equal(o.atual(), 'd');

  // falha: volta ao confirmado e "tentar de novo" reenvia
  let quebrado = true;
  const falhas = [];
  const visto = [];
  const f = criarOtimista({ inicial: false, mostrar: (v) => visto.push(v), enviar: async (v) => { if (quebrado) throw new Error('sem rede'); return v; }, aoFalhar: (erro, tentar) => falhas.push([erro.message, tentar]) });
  await f.definir(true);
  assert.deepEqual([visto, f.atual(), falhas[0][0]], [[true, false], false, 'sem rede']);
  quebrado = false;
  await falhas[0][1]();
  assert.equal(f.atual(), true);
});

test('interface otimista: rota de alternar que responde o contrário converge sem laço infinito', async () => {
  const { criarOtimista } = await import('../public/core/assincrono.js');
  let servidor = true; // já curtida em outra aba, mas a tela mostra "não curtida"
  let pedidos = 0;
  const o = criarOtimista({ inicial: false, mostrar: () => {}, enviar: async () => { pedidos += 1; servidor = !servidor; return servidor; } });
  await o.definir(true);
  assert.deepEqual([o.atual(), servidor], [true, true]);
  assert.ok(pedidos <= 3);
  const teimosa = criarOtimista({ inicial: false, mostrar: () => {}, enviar: async () => false });
  await teimosa.definir(true);
  assert.equal(teimosa.atual(), false, 'servidor manda');
});

test('padrões: última série e matéria por professor, sem aceitar o que não existe no catálogo', async () => {
  const { lerPreferencias: ler, guardarPreferencias: guardar, bimestreDoMes } = await import('../public/core/preferencias.js');
  const dados = new Map();
  const armazem = { getItem: (k) => dados.get(k) ?? null, setItem: (k, v) => dados.set(k, v) };
  assert.deepEqual(ler(armazem, 'ana'), {});
  guardar(armazem, 'ana', { serie: '7', materia: 'historia' });
  assert.deepEqual(ler(armazem, 'ana'), { serie: '7', materia: 'historia' });
  assert.deepEqual(ler(armazem, 'bia'), {}, 'outro professor no mesmo computador');
  guardar(armazem, 'ana', { serie: '7', materia: 'quimica' });
  assert.deepEqual(ler(armazem, 'ana'), { serie: '7' }, 'Química não existe no 7º ano');
  guardar(armazem, 'ana', { serie: '99', materia: 'historia' });
  assert.deepEqual(ler(armazem, 'ana'), {});
  dados.set('proff:preferencias:ana', '{quebrado');
  assert.deepEqual(ler(armazem, 'ana'), {});
  guardar({ setItem() { throw new Error('cheio'); } }, 'ana', { serie: '7' }); // não quebra
  assert.deepEqual([0, 2, 4, 7, 11].map((m) => bimestreDoMes(new Date(2026, m, 15))), [1, 1, 2, 3, 4]);
});
