// Cartão-resposta "fotografado" para os testes: desenha o cartão preenchido e o deforma como uma foto de celular
// (perspectiva, giro, sombra, ruído e desfoque leve). Sem dependências.
import { CARTAO, CANTOS, ORIENTACAO, CODIGO, desenhoDoCartao, bitsDoCodigo, homografia } from '../public/core/cartao.js';

const K = 8; // pixels por mm no desenho plano

/** marcas: { chamada: '07', versao: 'B', respostas: ['A', null, 'C'…] } — cada resposta pode ter várias letras ("AC"). */
export function desenharPreenchido(questoes, codigo, marcas, { forca = 0.95 } = {}) {
  const w = CARTAO.largura * K;
  const h = CARTAO.altura * K;
  const g = new Uint8Array(w * h).fill(238);
  const quadrado = (x, y, lado) => {
    for (let j = Math.round((y - lado / 2) * K); j < (y + lado / 2) * K; j++) for (let i = Math.round((x - lado / 2) * K); i < (x + lado / 2) * K; i++) g[j * w + i] = 20;
  };
  const disco = (p, raio, cheio, tom = 30) => {
    const r = raio * K;
    for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) {
      const d = Math.hypot(i, j);
      if (d <= r && (cheio || d > r - 0.25 * K)) g[Math.round(p.y * K + j) * w + Math.round(p.x * K + i)] = tom;
    }
  };
  CANTOS.forEach(([x, y]) => quadrado(x, y, CARTAO.canto));
  quadrado(ORIENTACAO.x, ORIENTACAO.y, ORIENTACAO.lado);
  bitsDoCodigo(codigo).filter((b) => b.ligado).forEach((b) => quadrado(b.x, b.y, CODIGO.lado));
  const d = desenhoDoCartao(questoes);
  const todas = [...d.chamada.flat(), ...d.versao, ...d.linhas.flatMap((l) => l.bolinhas)];
  todas.forEach((p) => disco(p, CARTAO.raio, false));
  const marcar = (p) => disco(p, CARTAO.raio * forca, true, 60);
  [...(marcas.chamada || '')].forEach((c, i) => c !== '-' && marcar(d.chamada[i][Number(c)]));
  d.versao.filter((p) => p.texto === marcas.versao).forEach(marcar);
  d.linhas.forEach((l, i) => l.bolinhas.filter((p) => (marcas.respostas[i] || '').includes(p.texto)).forEach(marcar));
  return { g, w, h };
}

/** Coloca os cartões numa foto w×h. `cantos`: onde cai cada canto do papel (alto-esq., alto-dir., baixo-dir., baixo-esq.). */
export function fotografar(cartoes, w, h, { sombra = 0, ruido = 0, fundo = 150 } = {}) {
  const foto = new Float32Array(w * h).fill(fundo);
  let s = 12345;
  const acaso = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296 - 0.5; };
  for (const { desenho, cantos } of cartoes) {
    const inv = homografia(cantos, [[0, 0], [desenho.w - 1, 0], [desenho.w - 1, desenho.h - 1], [0, desenho.h - 1]]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let soma = 0;
      let n = 0;
      for (const [dx, dy] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
        const [u, v] = inv(x + dx, y + dy);
        if (u >= 0 && v >= 0 && u < desenho.w && v < desenho.h) { soma += desenho.g[Math.floor(v) * desenho.w + Math.floor(u)]; n++; }
      }
      if (n) foto[y * w + x] = soma / n;
    }
  }
  return Uint8Array.from(foto, (v, i) => Math.max(0, Math.min(255, v * (1 - sombra * ((i % w) / w)) + acaso() * ruido)));
}
