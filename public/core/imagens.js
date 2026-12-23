// Imagens nos slides: do Wikimedia Commons (com autor e licença) ou enviadas pelo professor.
// Só dados: quem desenha é slides-render.js e pptx.js. Sem DOM, sem node:*.

export const LIMITE_IMAGEM = 500_000; // bytes do arquivo enviado (o navegador reduz antes)
const texto = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');

/** Licenças do Commons que permitem usar e adaptar com crédito. "NC" e "ND" não existem lá; o resto fica de fora. */
const LICENCA_LIVRE = /^(cc0|cc[ -]by(-sa)?[ -]\d|public domain|pd\b|domínio público)/i;
export const licencaLivre = (nome) => LICENCA_LIVRE.test(String(nome || '').trim());

const urlDe = (valor) => { try { const u = new URL(valor); return u.protocol === 'https:' && !u.username && !u.port ? u : null; } catch { return null; } };
const doWikimedia = (u) => u && (u.hostname === 'upload.wikimedia.org');

/**
 * Confere a imagem que vai no slide. O endereço precisa ser do Wikimedia, do Storage do próprio projeto ou, no modo de
 * demonstração, uma imagem embutida: os slides também abrem para outros professores (comunidade).
 */
export function limparImagem(img, { storage = '', embutida = false } = {}) {
  if (!img || typeof img !== 'object') return null;
  const endereco = String(img.url || '');
  const u = urlDe(endereco);
  const doStorage = Boolean(storage && u && u.href.startsWith(`${storage}/storage/v1/object/public/${BALDE}/`));
  const dataUrl = embutida && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(endereco) && endereco.length < LIMITE_IMAGEM * 1.4;
  if (!doWikimedia(u) && !doStorage && !dataUrl) return null;
  const origem = doWikimedia(u) ? 'commons' : 'professor';
  const autor = texto(img.autor, 120);
  const licenca = texto(img.licenca, 60);
  if (origem === 'commons' && (!licencaLivre(licenca) || !autor)) return null;
  const pagina = urlDe(String(img.pagina || ''));
  const linkLicenca = urlDe(String(img.licenca_url || '').replace(/^http:/, 'https:'));
  return {
    url: dataUrl ? endereco : u.href, origem, alt: texto(img.alt, 200) || 'Imagem do slide', autor,
    ...(licenca ? { licenca } : {}),
    ...(pagina?.hostname === 'commons.wikimedia.org' ? { pagina: pagina.href } : {}),
    ...(linkLicenca && /(^|\.)creativecommons\.org$/.test(linkLicenca.hostname) ? { licenca_url: linkLicenca.href } : {}),
  };
}
export const BALDE = 'imagens-aulas';

/** Crédito que aparece embaixo da imagem, na tela e no .pptx. */
export function creditoDaImagem(img) {
  if (!img) return '';
  if (img.origem === 'commons') return `${img.autor} · ${img.licenca} · Wikimedia Commons`;
  return img.autor ? `Imagem: ${img.autor}` : '';
}

/** Tipo pelo conteúdo do arquivo (não pelo nome): só JPEG, PNG e WebP. */
export function tipoDaImagem(bytes) {
  const b = bytes || [];
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  const ascii = (i, n) => String.fromCharCode(...Array.from(b.slice(i, i + n)));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'image/webp';
  return null;
}

export const urlDaBuscaCommons = (busca, largura = 960) => `https://commons.wikimedia.org/w/api.php?${new URLSearchParams({
  action: 'query', format: 'json', formatversion: '2', origin: '*',
  generator: 'search', gsrnamespace: '6', gsrlimit: '30', gsrsearch: `${busca} filetype:bitmap|drawing`,
  prop: 'imageinfo', iiprop: 'url|mime|size|extmetadata', iiurlwidth: String(largura),
  iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ImageDescription',
})}`;

/** Resposta da API do Commons → imagens usáveis (licença livre e autor informado). `semHtml` tira as marcas do texto. */
export function lerBuscaCommons(json, semHtml = (t) => String(t || '').replace(/<[^>]*>/g, ' ')) {
  return (json?.query?.pages || [])
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((p) => {
      const i = p.imageinfo?.[0];
      if (!i || !/^image\/(jpeg|png|svg\+xml|webp)$/.test(i.mime || '') || (i.width || 0) < 300) return null;
      const m = i.extmetadata || {};
      const nome = String(p.title || '').replace(/^(File|Ficheiro|Arquivo):/i, '').replace(/\.\w+$/, '').replace(/_/g, ' ');
      return limparImagem({
        url: i.thumburl || i.url, pagina: i.descriptionurl, autor: semHtml(m.Artist?.value), licenca: semHtml(m.LicenseShortName?.value),
        licenca_url: m.LicenseUrl?.value, alt: semHtml(m.ImageDescription?.value) || nome,
      });
    })
    .filter(Boolean);
}
