// Cartão-resposta: o mesmo desenho serve para imprimir (SVG, em aula-correcao.js) e para ler a foto.
// A leitura roda no aparelho do professor: a foto não sai dele e não gasta pedido à IA. Sem DOM, sem node:*.
//
// Medidas em milímetros. Quatro quadrados nos cantos corrigem a perspectiva; o quadradinho ao lado do
// primeiro diz qual lado está para cima; a faixa de 8 quadradinhos identifica a avaliação.

export const CARTAO = { largura: 180, altura: 110, canto: 8, raio: 2.3 };
const LINHA = 6.2;
const TOPO = 32;
export const POR_COLUNA = 10;
export const MAX_NO_CARTAO = 30;
export const LETRAS = 'ABCDE';
export const CANTOS = [[6, 6], [174, 6], [174, 104], [6, 104]]; // no sentido do relógio, a partir do alto à esquerda
export const ORIENTACAO = { x: 18, y: 6, lado: 5 };
const SEM_MARCA = [[162, 6], [162, 104], [18, 104]]; // a marca de orientação apareceria aqui se o cartão estivesse girado
export const CODIGO = { y: 98, x: 60, passo: 8, lado: 4 };

/** Número de 0 a 255 que identifica a avaliação (cartão de outra prova é recusado). */
export function codigoDaProva(aulaId, total) {
  let h = 2166136261;
  for (const c of `${aulaId}:${total}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return (h ^ (h >>> 8) ^ (h >>> 16) ^ (h >>> 24)) & 255;
}

/** Posição de cada bolinha. `questoes`: [{ numero, opcoes }] na ordem da versão. */
export function desenhoDoCartao(questoes) {
  const chamada = [0, 1].map((c) => Array.from({ length: 10 }, (_, d) => ({ x: 16 + c * 8, y: TOPO + d * LINHA, texto: String(d) })));
  const versao = ['A', 'B'].map((v, i) => ({ x: 36, y: TOPO + i * LINHA, texto: v }));
  const linhas = questoes.slice(0, MAX_NO_CARTAO).map((q, i) => {
    const x0 = 52 + Math.floor(i / POR_COLUNA) * 40;
    const y = TOPO + (i % POR_COLUNA) * LINHA;
    return { numero: q.numero, x: x0, y, bolinhas: Array.from({ length: Math.min(5, q.opcoes || 5) }, (_, k) => ({ x: x0 + 8 + k * LINHA, y, texto: LETRAS[k] })) };
  });
  return { chamada, versao, linhas };
}
export const bitsDoCodigo = (codigo) => Array.from({ length: 8 }, (_, i) => ({ x: CODIGO.x + i * CODIGO.passo, y: CODIGO.y, ligado: Boolean((codigo >> (7 - i)) & 1) }));

// ---------------------------------------------------------------------------
// leitura
// ---------------------------------------------------------------------------
/** Imagem RGBA (canvas) → tons de cinza. */
export function paraCinza(rgba) {
  const g = new Uint8Array(rgba.length / 4);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) g[j] = (rgba[i] * 77 + rgba[i + 1] * 150 + rgba[i + 2] * 29) >> 8;
  return g;
}

/** Escuro em relação à vizinhança (aguenta sombra e luz desigual). */
function escuros(g, w, h) {
  const W = w + 1;
  const soma = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let linha = 0;
    for (let x = 0; x < w; x++) {
      linha += g[y * w + x];
      soma[(y + 1) * W + x + 1] = soma[y * W + x + 1] + linha;
    }
  }
  const r = Math.max(8, Math.round(Math.max(w, h) / 24));
  const b = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r);
    const y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(w, x + r + 1);
      const media = (soma[y1 * W + x1] - soma[y0 * W + x1] - soma[y1 * W + x0] + soma[y0 * W + x0]) / ((y1 - y0) * (x1 - x0));
      if (g[y * w + x] < media * 0.78) b[y * w + x] = 1;
    }
  }
  return b;
}

/** Manchas escuras cheias e quase quadradas: candidatas a canto do cartão. */
function quadrados(b, w, h) {
  const visto = new Uint8Array(w * h);
  const pilha = new Int32Array(w * h);
  const lado = Math.max(w, h);
  const minimo = (lado * 0.008) ** 2;
  const maximo = (lado * 0.08) ** 2;
  const achados = [];
  for (let i = 0; i < b.length; i++) {
    if (!b[i] || visto[i]) continue;
    let n = 0; let sx = 0; let sy = 0; let sxx = 0; let syy = 0; let sxy = 0; let topo = 0;
    pilha[topo++] = i;
    visto[i] = 1;
    while (topo) {
      const p = pilha[--topo];
      const x = p % w;
      const y = (p - x) / w;
      n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
      if (x > 0 && b[p - 1] && !visto[p - 1]) { visto[p - 1] = 1; pilha[topo++] = p - 1; }
      if (x < w - 1 && b[p + 1] && !visto[p + 1]) { visto[p + 1] = 1; pilha[topo++] = p + 1; }
      if (y > 0 && b[p - w] && !visto[p - w]) { visto[p - w] = 1; pilha[topo++] = p - w; }
      if (y < h - 1 && b[p + w] && !visto[p + w]) { visto[p + w] = 1; pilha[topo++] = p + w; }
    }
    if (n < minimo || n > maximo) continue;
    const cx = sx / n;
    const cy = sy / n;
    const a = sxx / n - cx * cx;
    const c = syy / n - cy * cy;
    const d = sxy / n - cx * cy;
    // momento de inércia / área²: 1/6 num quadrado cheio; cresce em letras, linhas e formas vazadas
    if ((a + c) / n > 0.2) continue;
    const raiz = Math.sqrt(((a - c) / 2) ** 2 + d * d);
    if (((a + c) / 2 + raiz) > 3.2 * Math.max(1e-6, (a + c) / 2 - raiz)) continue;
    achados.push({ x: cx, y: cy, area: n });
  }
  return achados.sort((p, q) => q.area - p.area).slice(0, 36);
}

/** Homografia que leva os 4 pontos `de` aos 4 pontos `para`. */
export function homografia(de, para) {
  const m = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = de[i];
    const [u, v] = para[i];
    m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let l = c + 1; l < 8; l++) if (Math.abs(m[l][c]) > Math.abs(m[p][c])) p = l;
    if (Math.abs(m[p][c]) < 1e-9) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let l = 0; l < 8; l++) {
      if (l === c) continue;
      const k = m[l][c] / m[c][c];
      if (k) for (let j = c; j < 9; j++) m[l][j] -= k * m[c][j];
    }
  }
  const s = m.map((l, i) => l[8] / l[i]);
  return (x, y) => { const d = s[6] * x + s[7] * y + 1; return [(s[0] * x + s[1] * y + s[2]) / d, (s[3] * x + s[4] * y + s[5]) / d]; };
}

/** Parte escura (0 a 1) de um disco do cartão. */
function preenchimento(b, w, h, H, x, y, raio) {
  let n = 0;
  let escuro = 0;
  for (let i = -4; i <= 4; i++) {
    for (let j = -4; j <= 4; j++) {
      if (i * i + j * j > 17) continue;
      const [u, v] = H(x + (i / 4) * raio, y + (j / 4) * raio);
      const px = Math.round(u);
      const py = Math.round(v);
      if (px < 0 || py < 0 || px >= w || py >= h) return 0;
      n++;
      escuro += b[py * w + px];
    }
  }
  return escuro / n;
}

function areaDoQuadrilatero(p) {
  let s = 0;
  for (let i = 0; i < 4; i++) { const [x1, y1] = p[i]; const [x2, y2] = p[(i + 1) % 4]; s += x1 * y2 - x2 * y1; }
  return s / 2;
}

/** O quadrilátero é mesmo um cartão? Confere o tamanho de cada canto e a marca de orientação nas 4 posições. */
function encaixar(b, w, h, quatro) {
  const cx = quatro.reduce((s, p) => s + p.x, 0) / 4;
  const cy = quatro.reduce((s, p) => s + p.y, 0) / 4;
  const ordem = [...quatro].sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx)); // sentido do relógio na tela
  const pontos = ordem.map((p) => [p.x, p.y]);
  for (let i = 0; i < 4; i++) { // convexo
    const [a, c, d] = [pontos[i], pontos[(i + 1) % 4], pontos[(i + 2) % 4]];
    if ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0]) <= 0) return null;
  }
  for (let giro = 0; giro < 4; giro++) {
    const destino = CANTOS.map((_, i) => pontos[(i + giro) % 4]);
    const H = homografia(CANTOS, destino);
    if (!H) continue;
    const meio = CARTAO.canto / 2;
    const tamanhos = CANTOS.every(([x, y], i) => {
      const previsto = Math.abs(areaDoQuadrilatero([H(x - meio, y - meio), H(x + meio, y - meio), H(x + meio, y + meio), H(x - meio, y + meio)]));
      const real = ordem[(i + giro) % 4].area;
      return real > previsto * 0.6 && real < previsto * 1.6;
    });
    if (!tamanhos) continue;
    if (preenchimento(b, w, h, H, ORIENTACAO.x, ORIENTACAO.y, ORIENTACAO.lado * 0.35) < 0.8) continue;
    if (SEM_MARCA.some(([x, y]) => preenchimento(b, w, h, H, x, y, ORIENTACAO.lado * 0.35) > 0.3)) continue;
    return { H, area: Math.abs(areaDoQuadrilatero(pontos)), pontos: destino };
  }
  return null;
}

const MARCADA = 0.5;
const FRACA = 0.28;
/** Qual bolinha está marcada numa linha: { indice, duvida }. */
export function escolher(fracoes) {
  const marcadas = fracoes.map((f, i) => [f, i]).filter(([f]) => f >= MARCADA);
  if (marcadas.length > 1) return { indice: null, duvida: 'mais de uma marca' };
  const maior = Math.max(...fracoes);
  if (marcadas.length === 1) {
    const resto = Math.max(0, ...fracoes.filter((_, i) => i !== marcadas[0][1]));
    return { indice: marcadas[0][1], duvida: resto >= FRACA ? 'há outra marca fraca' : '' };
  }
  return { indice: null, duvida: maior >= FRACA ? 'marca fraca' : '' };
}

function lerUm(b, w, h, { H, pontos }, questoesPorVersao) {
  const fr = (p) => preenchimento(b, w, h, H, p.x, p.y, CARTAO.raio * 0.72);
  const codigo = bitsDoCodigo(0).reduce((s, p) => s * 2 + (preenchimento(b, w, h, H, p.x, p.y, CODIGO.lado * 0.35) > 0.5 ? 1 : 0), 0);
  const modelo = desenhoDoCartao([]);
  const duvidas = [];
  const v = escolher(modelo.versao.map(fr));
  const versao = v.indice === 1 ? 'B' : 'A';
  if (v.duvida) duvidas.push(`versão: ${v.duvida}`);
  const digitos = modelo.chamada.map((coluna) => escolher(coluna.map(fr)));
  if (digitos.some((d) => d.duvida)) duvidas.push('número de chamada: confira');
  const lidos = digitos.map((d) => d.indice);
  // "7" pode ser marcado como 07 ou só numa coluna
  const chamada = lidos.every((d) => d === null) ? null : Number(lidos.map((d) => d ?? '').join(''));
  const questoes = questoesPorVersao[versao] || questoesPorVersao.A;
  const respostas = desenhoDoCartao(questoes).linhas.map((l) => {
    const r = escolher(l.bolinhas.map(fr));
    if (r.duvida) duvidas.push(`questão ${l.numero}: ${r.duvida}`);
    return r.indice === null ? null : LETRAS[r.indice];
  });
  return { codigo, versao, chamada, respostas, duvidas, pontos };
}

/**
 * Acha e lê todos os cartões de uma foto.
 * @param {Uint8Array} cinza
 * @param {{ A: object[], B?: object[] }} questoesPorVersao  [{ numero, opcoes }] na ordem de cada versão
 */
export function lerCartoes(cinza, w, h, questoesPorVersao) {
  const b = escuros(cinza, w, h);
  let livres = quadrados(b, w, h);
  const cartoes = [];
  for (let vez = 0; vez < 4 && livres.length >= 4; vez++) {
    let melhor = null;
    const n = livres.length;
    for (let i = 0; i < n - 3; i++) for (let j = i + 1; j < n - 2; j++) {
      if (livres[i].area > livres[j].area * 4) break;
      for (let k = j + 1; k < n - 1; k++) {
        if (livres[i].area > livres[k].area * 4) break;
        for (let l = k + 1; l < n; l++) {
          if (livres[i].area > livres[l].area * 4) break; // lista em ordem de tamanho: os próximos são menores ainda
          const quatro = [livres[i], livres[j], livres[k], livres[l]];
          const r = encaixar(b, w, h, quatro);
          if (r && (!melhor || r.area > melhor.r.area)) melhor = { r, quatro };
        }
      }
    }
    if (!melhor) break;
    cartoes.push(lerUm(b, w, h, melhor.r, questoesPorVersao));
    // o que está dentro do cartão lido (bolinhas pintadas, faixa do código) não pode formar outro cartão
    const dentro = (q) => melhor.r.pontos.every(([x1, y1], i) => { const [x2, y2] = melhor.r.pontos[(i + 1) % 4]; return (x2 - x1) * (q.y - y1) - (y2 - y1) * (q.x - x1) >= 0; });
    livres = livres.filter((q) => !melhor.quatro.includes(q) && !dentro(q));
  }
  return cartoes.sort((p, q) => p.pontos[0][1] - q.pontos[0][1]);
}

// ---------------------------------------------------------------------------
// do cartão para a caixa da correção em lote
// ---------------------------------------------------------------------------
export const linhaDoCartao = (c, nome = String(c.chamada)) => `${nome}${c.versao === 'B' ? ' (B)' : ''}: ${c.respostas.map((r) => r || '-').join(' ')}`;

/** Acrescenta as linhas lidas ao texto da caixa; o mesmo aluno é substituído. */
export function juntarLinhas(texto, novas) {
  const nome = (l) => l.split(/[:;,(]/)[0].trim().toLowerCase();
  const nomes = new Set(novas.map(nome));
  return [...String(texto || '').split('\n').filter((l) => l.trim() && !nomes.has(nome(l))), ...novas].join('\n');
}
