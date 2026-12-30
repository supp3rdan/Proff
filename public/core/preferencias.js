// Padrões que poupam cliques: a última série e matéria usadas e o bimestre do mês.
// Regras puras: o armazenamento (localStorage) vem de fora. Fica só neste navegador, separado por professor.

import { TODAS_AS_SERIES, etapaDaSerie, materiaNaEtapa } from './catalogo.js?v=__VERSAO__';

const chave = (usuarioId) => `proff:preferencias:${usuarioId || 'sem-login'}`;

/** { serie, materia } da última aula criada; só o que ainda existe no catálogo. */
export function lerPreferencias(armazem, usuarioId) {
  try {
    const { serie, materia } = JSON.parse(armazem.getItem(chave(usuarioId))) || {};
    if (!TODAS_AS_SERIES.includes(Number(serie))) return {};
    return { serie: String(serie), ...(materiaNaEtapa(materia, etapaDaSerie(serie)) ? { materia } : {}) };
  } catch {
    return {}; // sem armazenamento ou texto estragado: valem os padrões do app
  }
}
export function guardarPreferencias(armazem, usuarioId, { serie, materia }) {
  try { armazem.setItem(chave(usuarioId), JSON.stringify({ serie, materia })); } catch { /* navegação privada */ }
}

/** Bimestre letivo mais comum no mês: fev–abr, mai–jul, ago–set, out–dez (janeiro: planejando o 1º). */
export const bimestreDoMes = (data = new Date()) => [1, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 4][data.getMonth()];
