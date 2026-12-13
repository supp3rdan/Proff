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
