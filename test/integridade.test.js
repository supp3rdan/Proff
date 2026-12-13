import test from 'node:test';
import assert from 'node:assert/strict';
import * as db from '../lib/db.js';
process.env.DB_MEMORIA = '1';

test('worker e editor preservam componentes independentes e recusam sobrescrita', async () => {
  const a = await db.criarAula({ serie: 1, estado: { plano: { titulo: 'Inicial' } } });
  await Promise.all([
    db.atualizarAula(a, { estado: { ...a.estado, slides: { slides: [] } } }),
    db.atualizarAula(a, { estado: { ...a.estado, correcao: { alunos: [] } } }),
  ]);
  const b = await db.obterAula(a.id);
  assert.ok(b.estado.slides && b.estado.correcao);
  await assert.rejects(db.atualizarAula(a, { estado: { ...a.estado, prova: {} } }), db.Conflito);
  await db.atualizarAula(b, { titulo: 'Novo' });
  await assert.rejects(db.atualizarAula(b, { titulo: 'Antigo' }), db.Conflito);
});

test('a tarefa ativa é única e a posse antiga não grava nem repete efeitos', async () => {
  const a = await db.criarAula({ serie: 1 });
  const dados = { tipo: 'plano', aula_id: a.id };
  const t = await db.criarTarefa(dados);
  assert.equal((await db.criarTarefa(dados)).id, t.id);
  const antiga = await db.travarTarefa(t.id, -1);
  const atual = await db.travarTarefa(t.id, 330);
  const fim = { etapas: [], status: 'pronta' };
  const efeito = { aula: { titulo: 'Guardada' } };
  assert.equal(await db.concluirEtapa(antiga, fim, a, efeito), false);
  assert.equal((await db.obterAula(a.id)).titulo, null);
  assert.equal(await db.concluirEtapa(atual, fim, a, efeito), true);
  assert.equal(await db.concluirEtapa(atual, fim, a, efeito), false);
  assert.equal((await db.obterAula(a.id)).revisao, 1);
});

test('JSON fragmentado, pré-processado e limite UTF-8', async () => {
  const { lerCorpo } = await import('../lib/http.js');
  const b = Buffer.from('{"a":"á"}');
  assert.deepEqual(await lerCorpo([b.subarray(0, 7), b.subarray(7)]), { a: 'á' });
  for (const body of [[], null, '{']) await assert.rejects(lerCorpo({ body }), { status: 400 });
  const grande = { a: 'á'.repeat(400000) };
  for (const body of [grande, JSON.stringify(grande)]) await assert.rejects(lerCorpo({ body }), { status: 413 });
});
