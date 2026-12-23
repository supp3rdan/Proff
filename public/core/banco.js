// Montagem de prova a partir do banco de questões, por critérios. Tudo por código (sem IA).

const normal = (t) => String(t || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const DIFICULDADES = ['fácil', 'médio', 'difícil'];
export const MAX_QUESTOES = 30;

/** Uma cópia de cada questão: o banco guarda a mesma questão de novo quando a prova é gerada outra vez. */
export function semRepetidas(questoes) {
  const vistas = new Set();
  return questoes.filter((q) => {
    const chave = `${normal(q.enunciado)}|${(q.alternativas || []).map(normal).sort().join('|')}`;
    return !vistas.has(chave) && vistas.add(chave);
  });
}

/** O que o banco tem: total por tipo e dificuldade e por habilidade (para montar o formulário). */
export function resumoDoBanco(questoes) {
  const habilidades = new Map();
  const total = { multipla: 0, discursiva: 0 };
  for (const q of questoes) {
    total[q.tipo] += 1;
    for (const h of q.habilidades || []) habilidades.set(h, (habilidades.get(h) || 0) + 1);
  }
  return { total, habilidades: [...habilidades].map(([codigo, n]) => ({ codigo, n })).sort((a, b) => a.codigo.localeCompare(b.codigo)) };
}

const serve = (q, { tipo, nivel, habilidades }) => q.tipo === tipo && (!nivel || q.nivel === nivel)
  && (!habilidades?.length || (q.habilidades || []).some((h) => habilidades.includes(h)));

/**
 * Sorteia as questões pedidas, equilibrando as habilidades.
 * @param {object[]} questoes  questões do banco (já sem repetidas)
 * @param {{ habilidades?: string[], pedidos: {tipo: string, nivel?: string, quantidade: number}[] }} criterios
 * @returns {{ escolhidas: object[], faltam: {tipo, nivel, quantidade}[] }}  faltam = o que o banco não tem
 */
export function sortearQuestoes(questoes, { habilidades = [], pedidos }, sorteio = Math.random) {
  const usadas = new Set();
  const porHabilidade = new Map();
  const escolhidas = [];
  const faltam = [];
  const peso = (q) => Math.min(...((q.habilidades || []).filter((h) => !habilidades.length || habilidades.includes(h)).map((h) => porHabilidade.get(h) || 0)), Infinity);
  // pedidos com dificuldade definida primeiro: "qualquer" fica com o que sobrar
  const ordem = [...pedidos].sort((a, b) => Number(!a.nivel) - Number(!b.nivel));
  for (const { tipo, nivel, quantidade } of ordem) {
    let resta = quantidade;
    const candidatas = questoes.filter((q) => serve(q, { tipo, nivel, habilidades })).map((q) => ({ q, r: sorteio() }));
    while (resta > 0) {
      const livres = candidatas.filter(({ q }) => !usadas.has(q.id));
      if (!livres.length) break;
      livres.sort((a, b) => { const d = peso(a.q) - peso(b.q); return Number.isNaN(d) || d === 0 ? a.r - b.r : d; });
      const { q } = livres[0];
      usadas.add(q.id);
      for (const h of q.habilidades || []) porHabilidade.set(h, (porHabilidade.get(h) || 0) + 1);
      escolhidas.push(q);
      resta -= 1;
    }
    if (resta) faltam.push({ tipo, nivel, quantidade: resta });
  }
  return { escolhidas: ordenarProva(escolhidas), faltam };
}

/** Múltipla escolha antes das discursivas e, em cada grupo, da mais fácil para a mais difícil. */
export function ordenarProva(questoes) {
  const nivel = (q) => { const i = DIFICULDADES.indexOf(q.nivel); return i < 0 ? 1 : i; };
  return [...questoes].sort((a, b) => Number(a.tipo === 'discursiva') - Number(b.tipo === 'discursiva') || nivel(a) - nivel(b));
}

/** Outra questão do mesmo tipo (de preferência da mesma dificuldade e habilidade) para trocar na prévia. */
export function substituta(questoes, atual, emUso, { habilidades = [] } = {}, sorteio = Math.random) {
  const livres = questoes.filter((q) => q.tipo === atual.tipo && !emUso.includes(q.id) && serve(q, { tipo: atual.tipo, habilidades }));
  const nota = (q) => Number(q.nivel === atual.nivel) * 2 + Number((q.habilidades || []).some((h) => (atual.habilidades || []).includes(h)));
  return livres.map((q) => ({ q, r: sorteio() })).sort((a, b) => nota(b.q) - nota(a.q) || a.r - b.r)[0]?.q || null;
}

/** Questão do banco → questão da prova. Só leva a habilidade quando o banco tem UMA (com várias, seria palpite). */
export function questaoDoBanco(q, textoDaHabilidade = () => '') {
  const habilidade = q.habilidades?.length === 1 ? q.habilidades[0] : null;
  return {
    tipo: q.tipo, nivel: q.nivel, enunciado: q.enunciado, alternativas: q.alternativas || [], resposta: q.resposta, resolucao: q.resolucao || [],
    ...(habilidade ? { habilidade, habilidade_texto: textoDaHabilidade(habilidade), habilidade_do_banco: true } : {}),
    verificacao: { confere: null, resposta_verificador: null, do_banco: true },
  };
}
