import { timingSafeEqual } from 'node:crypto';

const LIMITE_CORPO = 800_000; // bytes (a apresentação editada pode ser grande)

export function enviarJSON(res, status, dados) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(dados));
}

/** Na Vercel o corpo já vem em req.body; no servidor local lemos o stream. */
export class CorpoInvalido extends Error {
  constructor(status = 400) {
    super(status === 413 ? 'Corpo da requisição muito grande.' : 'Envie um objeto JSON válido.');
    this.status = status;
  }
}

export async function lerCorpo(req) {
  const partes = [];
  let bytes = 0;
  function adicionar(parte) {
    const buffer = Buffer.isBuffer(parte) ? parte : Buffer.from(parte);
    bytes += buffer.length;
    if (bytes > LIMITE_CORPO) throw new CorpoInvalido(413);
    partes.push(buffer);
  }
  if (Number(req.headers?.['content-length']) > LIMITE_CORPO) throw new CorpoInvalido(413);
  if (req.body !== undefined) {
    adicionar(typeof req.body === 'string' || Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body));
  } else {
    for await (const parte of req) adicionar(parte);
  }
  try {
    const texto = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(partes));
    const dados = JSON.parse(texto || '{}');
    if (dados && typeof dados === 'object' && !Array.isArray(dados)) return dados;
  } catch { /* erro de entrada */ }
  throw new CorpoInvalido();
}

/** Se APP_SENHA estiver definida, exige o mesmo valor no cabeçalho x-proff-senha. */
export function senhaConfere(req) {
  const esperada = process.env.APP_SENHA;
  if (!esperada) return true;
  const recebida = String(req.headers['x-proff-senha'] || '');
  const a = Buffer.from(esperada);
  const b = Buffer.from(recebida);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function enviarHTML(res, status, html) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(html);
}

export function tokenDaRequisicao(req) {
  const h = String(req.headers.authorization || '');
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
}
