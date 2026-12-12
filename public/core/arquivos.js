// Regras puras de arquivos e de armazenamento local usadas pelas telas (sem DOM, sem node:*).

/** Nome de arquivo seguro para download: sem caracteres proibidos no Windows/Android, sem espaços repetidos, até 80 letras. */
export function nomeDeArquivoSeguro(texto, extensao = '') {
  const limpo = String(texto ?? '')
    .replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ')
    .replace(/[\\/:*?"<>|]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80)
    .trim();
  const base = limpo || 'Proff';
  const ext = extensao ? `.${String(extensao).replace(/^\./, '')}` : '';
  return `${base}${ext}`;
}

export const CHAVE_ULTIMOS_SLIDES = 'proff:ultima';
const PREFIXO_SLIDES = 'proff:slides:';
const INDICE_SLIDES = 'proff:slides-indice';
const MAXIMO_GUARDADOS = 5;

/**
 * Guarda os slides de UMA aula (`proff:slides:<id>`), para duas aulas abertas em abas diferentes não se
 * sobrescreverem, e mantém `proff:ultima` como alternativa. Só as últimas 5 aulas ficam guardadas (o
 * localStorage tem poucos MB). `armazenamento` é o localStorage (ou um objeto com getItem/setItem/removeItem).
 */
export function guardarSlides(armazenamento, aulaId, slides) {
  const dados = JSON.stringify({ slides });
  armazenamento.setItem(CHAVE_ULTIMOS_SLIDES, dados);
  if (!aulaId) return;
  const chave = `${PREFIXO_SLIDES}${aulaId}`;
  armazenamento.setItem(chave, dados);
  let indice = [];
  try { indice = JSON.parse(armazenamento.getItem(INDICE_SLIDES)) || []; } catch { indice = []; }
  indice = [chave, ...indice.filter((c) => c !== chave)];
  for (const velha of indice.slice(MAXIMO_GUARDADOS)) armazenamento.removeItem(velha);
  armazenamento.setItem(INDICE_SLIDES, JSON.stringify(indice.slice(0, MAXIMO_GUARDADOS)));
}

/** Lê os slides da aula pedida em `?aula=<id>`; sem id (ou sem dados dela), usa `proff:ultima`. Devolve `{slides}` ou null. */
export function lerSlides(armazenamento, busca = '') {
  const id = new URLSearchParams(busca).get('aula');
  const ler = (chave) => { try { return JSON.parse(armazenamento.getItem(chave)); } catch { return null; } };
  return (id && ler(`${PREFIXO_SLIDES}${id}`)) || ler(CHAVE_ULTIMOS_SLIDES);
}
