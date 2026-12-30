// Campos de formulário: aceitar o que o professor digita ou cola (Lei de Postel) e conferir na hora.
// Regras puras (sem DOM, sem node:*). Uma regra recebe o texto e devolve '' (certo) ou a mensagem do erro.
// O servidor confere tudo de novo com Zod (lib/validacao.js).

const texto = (v) => String(v ?? '').trim();

// ---------- normalizar ----------
/** Para comparar textos: sem acento, minúsculo, espaços simples. "Navegações" = "navegacoes". */
export const semAcento = (v) => texto(v).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ');

/** "mailto:Ana@Escola.com ", "<ana@escola.com>;" → "ana@escola.com" */
export const normalizarEmail = (v) => texto(v).replace(/^mailto:/i, '').replace(/[\s<>]/g, '').replace(/[.,;]+$/, '').toLowerCase();

/** Código da BNCC em qualquer formato: "ef07 hi-06" → "EF07HI06". */
export const normalizarCodigoBncc = (v) => texto(v).toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Número inteiro no meio do texto: "8 aulas" → 8, "2.026" → 2026. Sem número único, NaN. */
export function lerInteiro(v) {
  const achados = texto(v).replace(/(\d)\.(?=\d{3}(\D|$))/g, '$1').match(/-?\d+(?:[.,]\d+)?/g) || [];
  return achados.length === 1 && /^-?\d+$/.test(achados[0]) ? Number(achados[0]) : NaN;
}

/** Enquanto digita: "30122026" vira "30/12/2026". Só mexe em texto feito de números e separadores ("março de 2026" fica). */
export function formatarDataDigitada(v) {
  const t = String(v ?? '');
  if (!/^\d[\d/.\- ]*$/.test(t) || /^\d{4}\D/.test(t)) return t; // 2026-12-30: resolve ao sair do campo
  const partes = t.split(/[/.\- ]+/);
  for (const i of [0, 1]) {
    if ((partes[i] || '').length > 2) partes[i + 1] = partes[i].slice(2) + (partes[i + 1] || '');
    if (partes[i]) partes[i] = partes[i].slice(0, 2);
  }
  return partes.slice(0, 3).join('/').slice(0, 10);
}

/** Ao sair do campo: "1/2/26" e "2026-02-01" viram "01/02/2026". Data impossível ou texto livre ficam como estão. */
export function normalizarData(v) {
  const t = formatarDataDigitada(texto(v));
  const iso = t.match(/^(\d{4})\D(\d{1,2})\D(\d{1,2})$/);
  const [, d, m, a] = iso ? [null, iso[3], iso[2], iso[1]] : t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/) || [];
  if (!d) return t;
  const ano = a.length === 2 ? `20${a}` : a;
  const data = new Date(Date.UTC(Number(ano), Number(m) - 1, Number(d)));
  if (data.getUTCMonth() !== Number(m) - 1 || data.getUTCDate() !== Number(d)) return t;
  return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${ano}`;
}

// ---------- conferir ----------
export const regraTexto = (mensagem, minimo = 1) => (v) => (texto(v).length >= minimo ? '' : mensagem);
export function regraEmail(v) {
  const e = normalizarEmail(v);
  if (!e) return 'Informe o e-mail.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? '' : 'Confira o e-mail: falta algo como nome@escola.com.';
}
/** Senha não é aparada: espaço faz parte dela. */
export const regraSenha = (v) => (String(v ?? '').length >= 6 ? '' : 'A senha precisa ter pelo menos 6 caracteres.');
export const regraInteiro = (minimo, maximo, mensagem) => (v) => {
  const n = lerInteiro(v);
  return n >= minimo && n <= maximo ? '' : mensagem;
};
