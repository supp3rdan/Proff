// Regras puras do modo Apresentar (slides.html): navegação, posição no endereço e escala do palco.
// Sem DOM e sem node:* (roda no navegador e nos testes).

/** Tamanho do slide desenhado (16:9); a tela inteira é escalada a partir dele. */
export const LARGURA_SLIDE = 1280;
export const ALTURA_SLIDE = 720;

/** Mantém o índice dentro de 0..total-1. */
export const limitar = (indice, total) => Math.max(0, Math.min(Math.max(total - 1, 0), Math.trunc(Number(indice) || 0)));

/** "#5" → índice 4 (o endereço usa a numeração humana, a partir de 1). Fora da faixa: o mais próximo. */
export function indiceDoHash(hash, total) {
  const n = Number(String(hash || '').replace(/^#\/?/, ''));
  return Number.isFinite(n) && n >= 1 ? limitar(n - 1, total) : 0;
}

/** Índice → "#5". */
export const hashDoIndice = (indice) => `#${indice + 1}`;

/** Ação da tecla (ou null): setas, PageUp/PageDown, espaço, Home/End, S (anotações), F (tela cheia). */
export function acaoDaTecla(tecla) {
  const mapa = {
    ArrowRight: 'proximo', ArrowDown: 'proximo', PageDown: 'proximo', ' ': 'proximo', Enter: 'proximo',
    ArrowLeft: 'anterior', ArrowUp: 'anterior', PageUp: 'anterior', Backspace: 'anterior',
    Home: 'primeiro', End: 'ultimo',
    s: 'anotacoes', S: 'anotacoes', f: 'tela-cheia', F: 'tela-cheia',
  };
  return mapa[tecla] || null;
}

/** Novo índice depois da ação. */
export function navegar(indice, total, acao) {
  if (acao === 'proximo') return limitar(indice + 1, total);
  if (acao === 'anterior') return limitar(indice - 1, total);
  if (acao === 'primeiro') return 0;
  if (acao === 'ultimo') return limitar(total - 1, total);
  return limitar(indice, total);
}

/** Escala para o slide caber na área livre (largura x altura), sem distorcer. */
export function escalaDoPalco(largura, altura) {
  if (!(largura > 0) || !(altura > 0)) return 1;
  return Math.min(largura / LARGURA_SLIDE, altura / ALTURA_SLIDE);
}

/** Contador "3 / 17". */
export const contador = (indice, total) => `${total ? indice + 1 : 0} / ${total}`;

/** Gesto de deslizar no celular: distância horizontal mínima de 50 px e mais horizontal que vertical. */
export function acaoDoDeslize(dx, dy) {
  if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return null;
  return dx < 0 ? 'proximo' : 'anterior';
}
