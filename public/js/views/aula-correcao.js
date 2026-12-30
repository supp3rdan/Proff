// Aba "Correção e habilidades": cartão-resposta (imprimir e ler pela câmera) e correção de discursivas e redações.
// Recebe o contexto da tela da aula (aula.js); as regras ficam em core/cartao.js e core/discursivas.js.

import { post, patch } from '../api.js?v=__VERSAO__';
import { el, substituir, botao, ocupado, aviso, janela, confirmar, campo, seletor, anexar, barraDeAndamento, conferirNaHora, conferirCampos } from '../ui.js?v=__VERSAO__';
import {
  CARTAO, CANTOS, ORIENTACAO, CODIGO, MAX_NO_CARTAO, codigoDaProva, desenhoDoCartao, bitsDoCodigo, paraCinza, lerCartoes, linhaDoCartao, juntarLinhas,
} from '../../core/cartao.js?v=__VERSAO__';
import {
  LIMITES_DISCURSIVAS, lerRespostasDiscursivas, lerNota, mostrarNota, pedidosNecessarios, chaveDoNome,
} from '../../core/discursivas.js?v=__VERSAO__';
import { estimarEspera } from '../../core/assincrono.js?v=__VERSAO__';
import { contagem } from '../../core/texto.js?v=__VERSAO__';

// ---------------------------------------------------------------------------
// cartão-resposta
// ---------------------------------------------------------------------------
const SVG = 'http://www.w3.org/2000/svg';
function svg(tag, atributos, texto) {
  const no = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(atributos)) no.setAttribute(k, v);
  if (texto != null) no.textContent = texto;
  return no;
}

/** Questões de múltipla escolha de cada versão, na ordem da folha do aluno. */
function questoesPorVersao(estado) {
  const lista = (qs) => qs.filter((q) => q.tipo === 'multipla').map((q) => ({ numero: q.numero, opcoes: q.alternativas?.length || 5 }));
  return { A: lista(estado.versoes?.A || estado.prova.questoes), ...(estado.versoes?.B ? { B: lista(estado.versoes.B) } : {}) };
}

function desenharCartao({ questoes, versao, titulo, codigo }) {
  const s = svg('svg', { viewBox: `0 0 ${CARTAO.largura} ${CARTAO.altura}`, class: 'cartao-resposta', role: 'img', 'aria-label': `Cartão-resposta${versao ? `, versão ${versao}` : ''}` });
  const quadrado = (x, y, lado) => s.append(svg('rect', { x: x - lado / 2, y: y - lado / 2, width: lado, height: lado, fill: '#000' }));
  const texto = (x, y, t, tam = 3, extra = {}) => s.append(svg('text', { x, y, 'font-size': tam, 'font-family': 'Arial, sans-serif', fill: '#000', ...extra }, t));
  const bolinha = (p, cheia) => {
    s.append(svg('circle', { cx: p.x, cy: p.y, r: CARTAO.raio, fill: cheia ? '#000' : 'none', stroke: '#000', 'stroke-width': 0.25 }));
    // letra cinza-clara dentro da bolinha: não atrapalha a leitura da marca
    if (!cheia) texto(p.x, p.y + 0.95, p.texto, 2.6, { 'text-anchor': 'middle', fill: '#777' });
  };
  CANTOS.forEach(([x, y]) => quadrado(x, y, CARTAO.canto));
  quadrado(ORIENTACAO.x, ORIENTACAO.y, ORIENTACAO.lado);
  texto(26, 7.2, `${titulo.length > 62 ? `${titulo.slice(0, 61)}…` : titulo}${versao ? ` · Versão ${versao}` : ''}`, 3.6, { 'font-weight': 700 });
  texto(12, 18, 'Nome:');
  s.append(svg('line', { x1: 22, y1: 18.6, x2: 168, y2: 18.6, stroke: '#000', 'stroke-width': 0.25 }));
  texto(12, 24, 'Pinte a bolinha inteira, com caneta azul ou preta. Uma marca por linha. Não dobre nem rasure os quadrados.', 2.7);
  texto(20, 28.6, 'Nº', 2.8, { 'text-anchor': 'middle' });
  if (versao) texto(36, 28.6, 'Versão', 2.8, { 'text-anchor': 'middle' });
  const d = desenhoDoCartao(questoes);
  d.chamada.flat().forEach((p) => bolinha(p));
  if (versao) d.versao.forEach((p) => bolinha(p, versao === p.texto));
  for (const l of d.linhas) {
    texto(l.x + 3.4, l.y + 1.1, String(l.numero), 3.2, { 'text-anchor': 'end', 'font-weight': 700 });
    l.bolinhas.forEach((p) => bolinha(p));
  }
  bitsDoCodigo(codigo).filter((p) => p.ligado).forEach((p) => quadrado(p.x, p.y, CODIGO.lado));
  return s;
}

function imprimirCartoes(ctx) {
  const e = ctx.estado();
  const versoes = questoesPorVersao(e);
  if (versoes.A.length > MAX_NO_CARTAO) return aviso(`O cartão tem espaço para até ${MAX_NO_CARTAO} questões de múltipla escolha.`, 'erro');
  const quantidade = el('input', { type: 'number', min: '1', max: '60', value: '30', inputmode: 'numeric' });
  const j = janela('Imprimir cartões-resposta', [
    campo('Quantos alunos?', quantidade, versoes.B ? 'Metade sai com a versão A e metade com a versão B, já marcadas no cartão.' : 'Saem dois cartões por folha A4.'),
    el('p', { classe: 'dica', texto: 'Se mudar as questões depois, imprima de novo: a ordem no cartão segue a avaliação.' }),
  ], {
    acoes: [botao('Cancelar', () => j.fechar()), botao('Imprimir', () => {
      const n = Math.min(60, Math.max(1, Math.round(Number(quantidade.value)) || 30));
      const codigo = codigoDaProva(ctx.aula().id, versoes.A.length);
      const folhas = el('div', { classe: 'cartoes-impressao' });
      for (let i = 0; i < n; i++) {
        const versao = versoes.B ? (i < Math.ceil(n / 2) ? 'A' : 'B') : '';
        folhas.append(desenharCartao({ questoes: versoes[versao || 'A'], versao, titulo: e.prova.titulo || 'Avaliação', codigo }));
      }
      document.querySelector('.cartoes-impressao')?.remove();
      document.body.append(folhas);
      j.fechar();
      document.body.dataset.imprimir = 'cartoes';
      window.addEventListener('afterprint', () => { folhas.remove(); delete document.body.dataset.imprimir; }, { once: true });
      window.print();
    }, 'botao botao-primario')],
  });
}

/** Foto → pixels em cinza, já girada pelo EXIF e no máximo com 1600 px. */
async function pixelsDaFoto(arquivo) {
  const img = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const w = Math.round(img.width * k);
  const h = Math.round(img.height * k);
  const canvas = el('canvas', { width: w, height: h });
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0, w, h);
  img.close();
  return { cinza: paraCinza(c.getImageData(0, 0, w, h).data), w, h };
}

/** Botões do cartão-resposta. `caixa` = textarea da correção em lote, onde as leituras entram para o professor conferir. */
export function blocoCartao(ctx, caixa) {
  const saida = el('div', { role: 'status' });
  const arquivo = el('input', { type: 'file', accept: 'image/*', multiple: 'multiple', hidden: 'hidden', 'aria-label': 'Fotos dos cartões' });
  const camera = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: 'hidden', 'aria-label': 'Foto do cartão' });

  async function ler(fotos) {
    const e = ctx.estado();
    const versoes = questoesPorVersao(e);
    const codigo = codigoDaProva(ctx.aula().id, versoes.A.length);
    const linhas = [];
    const recados = [];
    let semNumero = 0;
    for (const [i, foto] of fotos.entries()) {
      substituir(saida, el('p', { classe: 'dica', texto: `Lendo a foto ${i + 1} de ${fotos.length}…` }));
      await new Promise((r) => setTimeout(r)); // deixa a tela atualizar
      const onde = fotos.length > 1 ? `Foto ${i + 1}` : 'Foto';
      let cartoes = [];
      try {
        const { cinza, w, h } = await pixelsDaFoto(foto);
        cartoes = lerCartoes(cinza, w, h, versoes);
      } catch {
        recados.push(`${onde}: não deu para abrir a imagem.`);
        continue;
      }
      if (!cartoes.length) recados.push(`${onde}: não achei um cartão. Mostre os quatro quadrados pretos, com boa luz e sem cortar.`);
      for (const c of cartoes) {
        if (c.codigo !== codigo) { recados.push(`${onde}: este cartão é de outra avaliação e foi ignorado.`); continue; }
        if (c.chamada === null) semNumero += 1;
        const nome = c.chamada === null ? `Sem número ${semNumero}` : String(c.chamada);
        if (linhas.some((l) => l.nome === nome)) { recados.push(`Nº ${nome} apareceu duas vezes: ficou o primeiro cartão.`); continue; }
        linhas.push({ nome, linha: linhaDoCartao(c, nome) });
        if (c.chamada === null) recados.push(`${nome}: o número de chamada não foi marcado. Troque pelo nome na caixa.`);
        c.duvidas.forEach((d) => recados.push(`${c.chamada === null ? nome : `Nº ${nome}`}, ${d}.`));
      }
    }
    if (linhas.length) caixa.value = juntarLinhas(caixa.value, linhas.map((l) => l.linha));
    substituir(saida,
      linhas.length ? el('p', { classe: 'aviso aviso-ok', texto: `${contagem(linhas.length, 'cartão lido', 'cartões lidos')}. Confira a caixa acima e toque em Corrigir.` }) : null,
      recados.length ? el('div', { classe: 'aviso aviso-atencao' }, [el('strong', { texto: 'Confira' }), el('ul', {}, recados.map((r) => el('li', { texto: r })))]) : null,
    );
  }
  for (const entrada of [arquivo, camera]) {
    entrada.addEventListener('change', async () => {
      const fotos = [...entrada.files];
      entrada.value = '';
      if (fotos.length) await ler(fotos);
    });
  }
  return el('div', { classe: 'bloco-cartao' }, [
    el('h3', { texto: 'Cartão-resposta' }),
    el('p', { classe: 'dica', texto: 'Imprima os cartões, aplique a avaliação e fotografe os cartões preenchidos. A leitura acontece neste aparelho: as fotos não são enviadas nem guardadas.' }),
    el('div', { classe: 'acoes acoes-esquerda' }, [
      botao('Imprimir cartões', () => imprimirCartoes(ctx)),
      botao('📷 Fotografar cartão', () => camera.click()),
      botao('Escolher fotos', () => arquivo.click()),
    ]),
    arquivo, camera, saida,
  ]);
}

// ---------------------------------------------------------------------------
// discursivas e redações
// ---------------------------------------------------------------------------
export function blocoDiscursivas(ctx) {
  const { t } = ctx;
  const questoes = ctx.estado().prova.questoes.filter((q) => q.tipo === 'discursiva');
  if (!questoes.length) return null;
  t.discursivas ||= { numero: null, rascunho: {}, segunda: false };
  const d = t.discursivas;
  if (!questoes.some((q) => q.numero === d.numero)) d.numero = questoes[0].numero;
  const q = questoes.find((x) => x.numero === d.numero);
  const redacao = Boolean(q.proposta);
  const lista = ctx.estado().correcao?.discursivas?.[q.numero] || [];
  const aplicar = (correcao) => { t.aula.estado = { ...t.aula.estado, correcao }; };

  const escolha = seletor(questoes.map((x) => [x.numero, `Questão ${x.numero}${x.proposta ? ' (redação)' : ''}`]), q.numero);
  escolha.addEventListener('change', () => { d.numero = Number(escolha.value); ctx.redesenhar(); });

  const caixa = el('textarea', {
    rows: '8', 'aria-describedby': 'ajuda-discursivas',
    placeholder: redacao ? '# Ana\nPrimeiro parágrafo da redação…\n\nSegundo parágrafo…\n\n# Bruno\n…' : 'Ana: resposta da Ana\n\nBruno: resposta do Bruno',
  });
  caixa.value = d.rascunho[q.numero] || '';
  caixa.addEventListener('input', () => { d.rascunho[q.numero] = caixa.value; });
  const segunda = el('input', { type: 'checkbox', checked: d.segunda ? 'checked' : null });
  segunda.addEventListener('change', () => { d.segunda = segunda.checked; });
  const andamento = el('div');

  async function sugerir() {
    const { respostas, erros } = lerRespostasDiscursivas(caixa.value, { redacao });
    if (!respostas.length) return aviso(erros[0] || 'Cole as respostas dos alunos.', 'erro');
    const jaTem = new Set(lista.map((r) => chaveDoNome(r.nome)));
    const troca = respostas.filter((r) => jaTem.has(chaveDoNome(r.nome))).length;
    const pedidos = pedidosNecessarios(respostas.length, { redacao, segunda: d.segunda });
    const linhas = [
      `${contagem(respostas.length, 'resposta', 'respostas')} para a questão ${q.numero}. Vai usar ${contagem(pedidos, 'pedido', 'pedidos')} do limite diário de IA.`,
      troca ? `${contagem(troca, 'aluno já tem correção que será substituída', 'alunos já têm correção que será substituída')}.` : '',
      erros.length ? `Ficam de fora: ${erros.join(' ')}` : '',
    ].filter(Boolean);
    if (!(await confirmar(linhas.join(' '), 'Sugerir notas'))) return;
    const tamanho = redacao ? 1 : LIMITES_DISCURSIVAS.lote;
    const restantes = [...respostas];
    let falha = null;
    // barra com o tempo que falta e, embaixo, cada sugestão assim que chega
    const inicio = Date.now();
    let ultima = inicio;
    const barra = barraDeAndamento(() => {
      const feitas = respostas.length - restantes.length;
      const { texto } = estimarEspera({ feitas, total: respostas.length, ateUltima: (ultima - inicio) / 1000, desdeUltima: (Date.now() - ultima) / 1000, segPorParte: redacao ? 20 : 3 });
      return { feitas, total: respostas.length, texto: `${feitas} de ${contagem(respostas.length, 'corrigida')}${texto ? ` · ${texto}` : ''}` };
    });
    const parciais = el('ul', { classe: 'parciais', role: 'status' });
    substituir(andamento, barra.elemento, el('p', { classe: 'dica', texto: 'Deixe esta tela aberta. Você revisa cada nota no fim.' }), parciais);
    while (restantes.length) {
      try {
        const r = await post(`aulas/${t.aula.id}/correcao/discursivas`, { numero: q.numero, respostas: restantes.slice(0, tamanho), segunda: redacao && d.segunda });
        aplicar(r.correcao);
        const nomes = new Set(restantes.splice(0, tamanho).map((x) => chaveDoNome(x.nome)));
        ultima = Date.now();
        barra.atualizar();
        anexar(parciais, ...(r.correcao.discursivas?.[q.numero] || []).filter((x) => nomes.has(chaveDoNome(x.nome)))
          .map((x) => el('li', { texto: `${x.nome}: sugestão ${mostrarNota(x.sugestao.nota, redacao)}` })));
      } catch (erro) { falha = erro; break; }
    }
    window.dispatchEvent(new Event('proff:uso'));
    // o que não foi corrigido continua na caixa, no formato que aceita qualquer texto
    d.rascunho[q.numero] = restantes.map((r) => `# ${r.nome}\n${r.texto}`).join('\n\n');
    ctx.redesenhar();
    if (falha) aviso(`${falha.message} ${contagem(restantes.length, 'resposta ficou', 'respostas ficaram')} na caixa para tentar de novo.`, 'erro');
    else aviso('Sugestões prontas. Revise e aceite as notas.');
  }

  async function salvarNotas(notas, mensagem) {
    try {
      aplicar((await patch(`aulas/${t.aula.id}/correcao/discursivas`, { numero: q.numero, notas })).correcao);
      aviso(mensagem);
      ctx.redesenhar();
    } catch (erro) {
      aviso(erro.message, 'erro');
    }
  }

  const prontas = lista.filter((r) => !r.revisada && r.sugestao.situacao === 'ok' && r.sugestao.nota != null);
  const faltam = lista.filter((r) => !r.revisada).length;
  const maximo = redacao ? 1000 : 10;
  const nivelDe = (n) => (n == null ? '—' : redacao ? `${n} de 200` : { 0: 'não atende', 0.5: 'em parte', 1: 'atende' }[n]);

  function cartaoDaResposta(r) {
    const nota = el('input', { type: 'text', inputmode: 'decimal', value: r.nota_final != null ? mostrarNota(r.nota_final, redacao).replace('.', '') : r.sugestao.nota != null ? mostrarNota(r.sugestao.nota, redacao).replace('.', '') : '' });
    const salvar = ocupado('Salvando…', () => {
      if (!conferirCampos(conferirNota)) return undefined;
      const valor = lerNota(nota.value, redacao);
      return salvarNotas([{ nome: r.nome, nota: valor }], `Nota de ${r.nome} salva.`);
    });
    const campoNota = campo(`Nota (0 a ${maximo})`, nota);
    const conferirNota = conferirNaHora(nota, (v) => (lerNota(v, redacao) === null ? `Digite uma nota de 0 a ${maximo}.` : ''));
    return el('article', { classe: `resposta-aluno ${r.revisada ? 'revisada' : ''}` }, [
      el('div', { classe: 'resposta-topo' }, [
        el('h4', { texto: r.nome }),
        el('span', { classe: 'chip-status', texto: r.revisada ? `✓ Nota ${mostrarNota(r.nota_final, redacao)}` : `Sugestão da IA: ${mostrarNota(r.sugestao.nota, redacao)}` }),
      ]),
      el('details', { ...(redacao ? {} : { open: 'open' }) }, [el('summary', { texto: redacao ? 'Ler a redação' : 'Resposta do aluno' }), el('p', { classe: 'texto-aluno', texto: r.texto })]),
      ...r.sugestao.alertas.map((a) => el('p', { classe: 'divergencia', texto: `⚠ ${a}` })),
      el('ul', { classe: 'criterios' }, r.sugestao.criterios.map((c) => el('li', {}, [
        el('strong', { texto: `${c.nome}: ${nivelDe(c.nivel)}` }),
        c.justificativa ? el('span', { texto: ` ${c.justificativa}` }) : null,
        c.trecho ? el('q', { texto: c.trecho }) : null,
      ]))),
      el('div', { classe: 'linha-nota' }, [campoNota, botao(r.revisada ? 'Salvar nota' : 'Aceitar nota', salvar, r.revisada ? 'botao' : 'botao botao-primario')]),
    ]);
  }

  const bloco = el('section', { classe: 'bloco-discursivas' });
  anexar(bloco,
    el('h2', { texto: 'Discursivas e redação' }),
    el('p', { id: 'ajuda-discursivas', classe: 'dica', texto: `A IA sugere e você decide: só as notas que você aceitar entram no desempenho da turma. ${redacao
      ? 'Comece cada redação com uma linha "# Nome" e cole o texto abaixo dela.'
      : 'Escreva "Nome: resposta" e separe os alunos com uma linha em branco. Respostas com vários parágrafos: use "# Nome" e o texto na linha de baixo.'} O nome não é enviado à IA, mas o texto é: tire dados pessoais.` }),
    questoes.length > 1 ? campo('Questão', escolha) : null,
    el('p', { classe: 'enunciado-correcao', texto: q.enunciado }),
    redacao ? null : el('p', { classe: 'resposta', texto: `Resposta esperada: ${q.resposta}` }),
    campo('Respostas dos alunos', caixa),
    redacao ? el('label', { classe: 'opcao' }, [segunda, el('span', { texto: ' Pedir uma segunda opinião a outro modelo (gasta o dobro de pedidos e avisa quando os dois discordam)' })]) : null,
    el('div', { classe: 'acoes acoes-esquerda' }, [botao('Sugerir notas', ocupado('Corrigindo…', sugerir), 'botao botao-primario')]),
    andamento,
    lista.length ? el('div', { classe: 'resposta-topo' }, [
      el('h3', { texto: faltam ? `${contagem(faltam, 'nota', 'notas')} para revisar` : 'Todas as notas revisadas' }),
      el('div', { classe: 'acoes' }, [
        prontas.length ? botao(`Aceitar ${prontas.length} sem alerta`, ocupado('Salvando…', async () => {
          if (!(await confirmar(`Aceitar a nota sugerida para ${contagem(prontas.length, 'aluno', 'alunos')} sem ler uma a uma? As que têm alerta ficam para você revisar.`, 'Aceitar'))) return;
          await salvarNotas(prontas.map((r) => ({ nome: r.nome, nota: r.sugestao.nota })), 'Notas aceitas.');
        })) : null,
        botao('Apagar respostas', ocupado('Apagando…', async () => {
          if (!(await confirmar(`Apagar os textos e as notas de ${contagem(lista.length, 'aluno', 'alunos')} nesta questão? Não dá para desfazer.`, 'Apagar'))) return;
          try {
            aplicar((await post(`aulas/${t.aula.id}/correcao/discursivas/apagar`, { numero: q.numero })).correcao);
            aviso('Respostas apagadas.');
            ctx.redesenhar();
          } catch (erro) { aviso(erro.message, 'erro'); }
        }), 'botao botao-perigo'),
      ].filter(Boolean)),
    ]) : null,
    ...[...lista].sort((a, b) => Number(a.revisada) - Number(b.revisada) || Number(b.sugestao.situacao === 'revisar') - Number(a.sugestao.situacao === 'revisar')).map(cartaoDaResposta),
  );
  return bloco;
}
