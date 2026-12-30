// Percepção de velocidade: regras puras por trás de progresso com prazo, interface otimista, campos e padrões.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estimarEspera, progressoDaTarefa } from '../public/core/assincrono.js';

test('espera com prazo: a contagem só diminui e, se estourar, a frase muda em vez de parar no zero', () => {
  const em = (desdeUltima) => estimarEspera({ segPorParte: 20, desdeUltima });
  assert.equal(em(0).texto, 'faltam cerca de 20 s');
  assert.equal(em(12).texto, 'faltam cerca de 10 s');
  assert.deepEqual([em(20).estourou, em(20).restanteSeg], [true, 0]);
  assert.match(em(90).texto, /demorando mais que o normal/);
  assert.equal(estimarEspera({ feitas: 3, total: 3 }).texto, '', 'terminou: sem estimativa');
  assert.equal(estimarEspera({ feitas: 2, total: 4, ateUltima: 120, desdeUltima: 10 }).texto, 'faltam cerca de 2 min');
});

test('progresso da tarefa: etapa demorada não faz a estimativa crescer', () => {
  const zero = Date.parse('2026-12-30T12:00:00Z');
  const iso = (s) => new Date(zero + s * 1000).toISOString();
  const tarefa = { criado_em: iso(0), atualizado_em: iso(40), etapas: ['pronto', 'pronto', 'gerando', 'aguardando'].map((situacao) => ({ situacao })) };
  const falta = [40, 50, 60, 75].map((s) => progressoDaTarefa(tarefa, zero + s * 1000).restanteSeg);
  assert.deepEqual(falta, [40, 30, 20, 5]);
  assert.match(progressoDaTarefa(tarefa, zero + 200000).texto, /^Etapa 3 de 4 · está demorando mais/);
});
