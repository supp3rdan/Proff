// Regras puras de texto para a interface (sem DOM, sem node:*).

/** "1 aula", "2 aulas", "0 aulas": número + singular ou plural. */
export const contagem = (n, singular, plural = `${singular}s`) => `${n} ${Number(n) === 1 ? singular : plural}`;

/**
 * Selo de uso da IA no topo: só aparece quando está acabando (≤ 15% do limite), para não expor detalhe técnico
 * a quem só quer dar aula. Uma geração (plano, slides…) faz vários pedidos; em "gerações", ~10 pedidos cada.
 * Devolve { mostrar, texto, alerta }.
 */
export function seloDeUso({ restantes, limite }) {
  const r = Math.max(0, Number(restantes) || 0);
  const l = Math.max(1, Number(limite) || 1);
  if (r > l * 0.15) return { mostrar: false, texto: '', alerta: false };
  if (r === 0) return { mostrar: true, texto: 'Limite de IA de hoje atingido: volta à meia-noite', alerta: true };
  const geracoes = Math.max(1, Math.floor(r / 10));
  return { mostrar: true, texto: `Restam cerca de ${contagem(geracoes, 'geração', 'gerações')} hoje`, alerta: true };
}

/** Só a palavra, concordando com o número: plural(1, 'criada') → "criada". */
export const plural = (n, singular, formaPlural = `${singular}s`) => (Number(n) === 1 ? singular : formaPlural);
