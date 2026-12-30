// Imagem de um slide: buscar no Wikimedia Commons (com autor e licença) ou enviar do aparelho.

import { post } from '../api.js?v=__VERSAO__';
import { el, substituir, botao, ocupado, aviso, janela, campo, executarNoBotao, conferirNaHora, conferirCampos } from '../ui.js?v=__VERSAO__';
import { regraTexto } from '../../core/campos.js?v=__VERSAO__';
import { urlDaBuscaCommons, lerBuscaCommons, creditoDaImagem, LIMITE_IMAGEM } from '../../core/imagens.js?v=__VERSAO__';

/** HTML da API do Commons → só o texto (o documento criado não roda scripts nem baixa imagens). */
const semHtml = (h) => new DOMParser().parseFromString(String(h || ''), 'text/html').body.textContent || '';

/** Reduz a foto no aparelho até caber no limite; sai em JPEG, sem os dados de localização da câmera. */
async function reduzir(arquivo) {
  const img = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  for (const [lado, qualidade] of [[1280, 0.85], [1280, 0.7], [1000, 0.7], [800, 0.6], [640, 0.5]]) {
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const canvas = el('canvas', { width: Math.round(img.width * k), height: Math.round(img.height * k) });
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff'; // fundo de PNG transparente
    c.fillRect(0, 0, canvas.width, canvas.height);
    c.drawImage(img, 0, 0, canvas.width, canvas.height);
    const dados = canvas.toDataURL('image/jpeg', qualidade).split(',')[1];
    if (dados.length * 0.75 <= LIMITE_IMAGEM) return dados;
  }
  throw new Error('Não foi possível reduzir esta imagem. Tente outra.');
}

/** @param {{ slide: object, numero: number, assunto: string, aulaId: string, salvar: (imagem: object|null) => Promise<void> }} o */
export function escolherImagem({ slide, numero, assunto, aulaId, salvar }) {
  const busca = el('input', { type: 'search', value: assunto.slice(0, 80), maxlength: '100' });
  const resultado = el('div', { 'aria-live': 'polite' });
  const guardar = async (imagem, mensagem) => {
    try {
      await salvar(imagem);
      j.fechar();
      aviso(mensagem);
    } catch (erro) {
      aviso(erro.message, 'erro');
    }
  };

  async function procurar() {
    const termo = busca.value.trim();
    if (!termo) return aviso('Escreva o que procurar.', 'erro');
    substituir(resultado, el('p', { classe: 'dica', texto: 'Procurando no Wikimedia Commons…' }));
    let imagens;
    try {
      const r = await fetch(urlDaBuscaCommons(termo), { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error();
      imagens = lerBuscaCommons(await r.json(), semHtml);
    } catch {
      return substituir(resultado, el('p', { classe: 'erro', texto: 'O Wikimedia Commons não respondeu. Tente de novo ou envie uma imagem sua.' }));
    }
    if (!imagens.length) return substituir(resultado, el('p', { classe: 'vazio', texto: 'Nada encontrado com licença livre e autor informado. Tente outras palavras ou o termo em inglês.' }));
    substituir(resultado, el('div', { classe: 'grade-imagens' }, imagens.map((img) => {
      const b = el('button', { type: 'button', classe: 'opcao-imagem', 'aria-label': `Usar: ${img.alt}` }, [
        el('img', { src: img.url, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer' }),
        el('small', { texto: creditoDaImagem(img) }),
      ]);
      b.addEventListener('click', () => executarNoBotao(b, null, () => guardar(img, 'Imagem colocada no slide.')));
      return b;
    })));
  }
  busca.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); procurar(); } });

  const arquivo = el('input', { type: 'file', accept: 'image/*' });
  const credito = el('input', { type: 'text', maxlength: '120', placeholder: 'Ex.: foto minha; Museu da Amazônia' });
  const descricao = el('input', { type: 'text', maxlength: '200', placeholder: 'Ex.: barco a vapor no porto de Manaus' });
  const enviar = botao('Enviar imagem', ocupado('Enviando…', async () => {
    if (!conferirCampos(conferirArquivo, conferirCredito)) return;
    try {
      const { url } = await post(`aulas/${aulaId}/imagem`, { dados: await reduzir(arquivo.files[0]) });
      await guardar({ url, autor: credito.value.trim(), alt: descricao.value.trim() || slide.titulo }, 'Imagem colocada no slide.');
    } catch (erro) {
      aviso(erro.name === 'InvalidStateError' || erro.name === 'EncodingError' ? 'Não deu para abrir esta imagem.' : erro.message, 'erro');
    }
  }));

  const j = janela(`Imagem do slide ${numero}`, [
    slide.imagem ? el('div', { classe: 'imagem-atual' }, [
      el('img', { src: slide.imagem.url, alt: slide.imagem.alt, referrerpolicy: 'no-referrer' }),
      el('div', {}, [el('p', { classe: 'dica', texto: creditoDaImagem(slide.imagem) }), botao('Tirar imagem', ocupado('Tirando…', () => guardar(null, 'Imagem retirada.')), 'botao botao-perigo')]),
    ]) : null,
    el('h3', { texto: 'Buscar no Wikimedia Commons' }),
    el('p', { classe: 'dica', texto: 'Só aparecem imagens de licença livre. O autor e a licença vão junto no slide e no PowerPoint. Confira se a imagem é adequada à turma.' }),
    campo('O que procurar', busca),
    el('div', { classe: 'acoes acoes-esquerda' }, botao('Buscar', ocupado('Buscando…', procurar), 'botao botao-primario')),
    resultado,
    el('h3', { texto: 'Ou enviar do aparelho' }),
    el('p', { classe: 'dica', texto: 'Use imagens suas ou que você pode usar. Não envie fotos em que alunos possam ser reconhecidos: quem tiver o endereço da imagem consegue abrir.' }),
    campo('Imagem', arquivo), campo('De quem é a imagem (crédito)', credito), campo('Descrição para quem não enxerga', descricao),
    el('div', { classe: 'acoes acoes-esquerda' }, enviar),
  ], { larga: true });
  const conferirArquivo = conferirNaHora(arquivo, () => (arquivo.files[0] ? '' : 'Escolha uma imagem.'));
  const conferirCredito = conferirNaHora(credito, regraTexto('Informe de quem é a imagem.'));
}
