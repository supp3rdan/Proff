// Utilidades de interface: criação de elementos, avisos, janelas e formatação.
// Todo texto entra por textContent (nunca innerHTML).

export { el, anexar, renderizarMatematica } from '../slides-render.js?v=__VERSAO__';
import { el, anexar } from '../slides-render.js?v=__VERSAO__';
import { progressoDaTarefa, estimarEspera } from '../core/assincrono.js?v=__VERSAO__';
import { ETAPAS, MATERIAS, rotuloSerie, materiasDaEtapa, nomeMateria, etapaDaSerie } from '../core/catalogo.js?v=__VERSAO__';

export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

export function substituir(alvo, ...itens) {
  alvo.replaceChildren();
  anexar(alvo, ...itens);
  return alvo;
}

export function botao(texto, aoClicar, classe = 'botao') {
  const b = el('button', { type: 'button', classe, texto });
  if (aoClicar) b.addEventListener('click', aoClicar);
  return b;
}

/**
 * Roda `fn` com o botão desabilitado e com `textoCarregando` no lugar do rótulo, e devolve o botão ao normal
 * no fim (dê certo ou erro). Um 2º clique enquanto `fn` roda é ignorado (devolve `undefined`). Erros de `fn`
 * continuam subindo: quem chama decide a mensagem.
 * @param {{disabled: boolean, textContent: string, dataset?: object, setAttribute?: Function, removeAttribute?: Function}} botao
 */
export async function executarNoBotao(botao, textoCarregando, fn) {
  if (!botao) return fn();
  if (botao.disabled || botao.dataset?.ocupado) return undefined;
  const rotulo = botao.textContent;
  botao.disabled = true;
  if (botao.dataset) botao.dataset.ocupado = '1';
  botao.setAttribute?.('aria-busy', 'true');
  if (textoCarregando) botao.textContent = textoCarregando;
  try {
    return await fn();
  } finally {
    botao.disabled = false;
    if (botao.dataset) delete botao.dataset.ocupado;
    botao.removeAttribute?.('aria-busy');
    if (textoCarregando) botao.textContent = rotulo;
  }
}

/**
 * Botão só com ícone (✏️ 🔄 👍 👎 ✕): ganha nome para leitor de tela (aria-label) e dica ao passar o mouse (title).
 * `marcado` (opcional) vira aria-pressed, para botões de alternar.
 */
export function rotular(b, nome, marcado) {
  b.setAttribute('aria-label', nome);
  b.title = nome;
  if (marcado !== undefined) b.setAttribute('aria-pressed', String(Boolean(marcado)));
  return b;
}

/** Manipulador de clique que protege o botão contra clique duplo: `botao('Salvar', ocupado('Salvando…', salvar))`. */
export const ocupado = (textoCarregando, fn) => (evento) => executarNoBotao(evento.currentTarget, textoCarregando, () => fn(evento));

/** Aviso rápido no canto da tela. Erro fica mais tempo; `acao` = { texto, fn } põe um botão (ex.: "Tentar de novo"). */
export function aviso(mensagem, tipo = 'ok', acao = null) {
  const caixa = el('div', { classe: `toast toast-${tipo}`, role: tipo === 'erro' ? 'alert' : 'status' }, el('span', { texto: mensagem }));
  if (acao) caixa.append(botao(acao.texto, () => { caixa.remove(); acao.fn(); }, 'botao botao-pequeno'));
  // pilha: um aviso novo não cobre o anterior (nem o botão dele)
  let pilha = document.querySelector('.toasts');
  if (!pilha) document.body.append(pilha = el('div', { classe: 'toasts' }));
  pilha.append(caixa);
  const tempo = acao ? 9000 : tipo === 'erro' ? 6000 : 3200;
  setTimeout(() => caixa.classList.add('saindo'), tempo);
  setTimeout(() => caixa.remove(), tempo + 500);
}
/** Falha de uma mudança que já aparecia na tela: diz que foi desfeita e oferece tentar de novo (ver `criarOtimista`). */
export const avisarDesfeito = (oQue) => (erro, tentar) => aviso(`${oQue} Desfizemos a mudança: ${erro.message}`, 'erro', { texto: 'Tentar de novo', fn: tentar });

/** Pilha de janelas abertas: o Esc fecha só a do topo. (Exportada para teste.) */
export function criarPilha() {
  const itens = [];
  return {
    empilhar: (item) => itens.push(item),
    remover: (item) => { const i = itens.indexOf(item); if (i >= 0) itens.splice(i, 1); return i >= 0; },
    topo: () => itens.at(-1),
    get tamanho() { return itens.length; },
  };
}
const abertas = criarPilha();
function aoApertarTecla(e) {
  if (e.key === 'Escape') abertas.topo()?.fechar();
}

/**
 * Janela modal simples. Devolve { fechar, corpo }. `aoFechar` roda uma vez, por qualquer caminho (botão, fundo, Esc),
 * para quem espera uma resposta (confirmar/perguntar) não ficar pendurado.
 */
export function janela(titulo, conteudo, { acoes = [], larga = false, aoFechar = null } = {}) {
  const fundo = el('div', { classe: 'modal-fundo' });
  const item = { fechar: () => {} };
  const fechar = () => {
    if (!abertas.remover(item)) return; // já fechada
    fundo.remove();
    if (!abertas.tamanho) document.removeEventListener('keydown', aoApertarTecla); // sem listener sobrando
    aoFechar?.();
  };
  item.fechar = fechar;
  const caixa = el('div', { classe: `modal ${larga ? 'modal-larga' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo }, [
    el('div', { classe: 'modal-topo' }, [el('h2', { texto: titulo }), rotular(botao('✕', fechar, 'botao-icone'), 'Fechar')]),
    el('div', { classe: 'modal-corpo' }, conteudo),
    acoes.length ? el('div', { classe: 'modal-acoes' }, acoes) : null,
  ]);
  fundo.append(caixa);
  fundo.addEventListener('click', (e) => { if (e.target === fundo) fechar(); });
  if (!abertas.tamanho) document.addEventListener('keydown', aoApertarTecla);
  abertas.empilhar(item);
  document.body.append(fundo);
  caixa.querySelector('input, textarea, select, button.botao-primario')?.focus();
  return { fechar, corpo: caixa };
}

/** Confirmação em janela. Resolve true/false. */
export function confirmar(mensagem, textoOk = 'Confirmar') {
  return new Promise((resolve) => {
    const j = janela('Confirmar', [el('p', { texto: mensagem })], {
      aoFechar: () => resolve(false), // Esc, ✕ ou clique no fundo = cancelar (resolve só vale na 1ª vez)
      acoes: [
        botao('Cancelar', () => j.fechar()),
        botao(textoOk, () => { resolve(true); j.fechar(); }, 'botao botao-primario'), // resolve antes: fechar() resolveria false
      ],
    });
  });
}

/** Pergunta um texto opcional (ex.: "o que mudar neste slide?"). Resolve string ou null. */
export function perguntar(titulo, rotulo, { placeholder = '', textoOk = 'OK' } = {}) {
  return new Promise((resolve) => {
    const campo = el('textarea', { rows: 3, placeholder, maxlength: 500 });
    const j = janela(titulo, [el('label', { classe: 'campo' }, [el('span', { texto: rotulo }), campo])], {
      aoFechar: () => resolve(null),
      acoes: [
        botao('Cancelar', () => j.fechar()),
        botao(textoOk, () => { resolve(campo.value.trim()); j.fechar(); }, 'botao botao-primario'),
      ],
    });
  });
}

export function campo(rotulo, controle, dica) {
  return el('label', { classe: 'campo' }, [el('span', { texto: rotulo }), controle, dica ? el('small', { classe: 'dica', texto: dica }) : null]);
}

/** Opções secundárias recolhidas. `resumo()` diz, com tudo fechado, o que está valendo. */
export function maisOpcoes(titulo, conteudo, resumo = () => '') {
  const valendo = el('span', { classe: 'dica' });
  const atualizar = () => { valendo.textContent = resumo(); };
  const elemento = el('details', { classe: 'mais-opcoes campo-inteiro' }, [
    el('summary', {}, [el('strong', { texto: titulo }), valendo]),
    el('div', { classe: 'mais-opcoes-corpo' }, conteudo),
  ]);
  for (const evento of ['input', 'change', 'toggle']) elemento.addEventListener(evento, atualizar);
  atualizar();
  return { elemento, atualizar };
}

let campos = 0;
/**
 * Confere um campo na hora: ao sair dele e, depois do primeiro erro, a cada tecla. A mensagem fica junto do campo.
 * `regra(valor)` devolve '' ou o erro; `normalizar(valor)` arruma o texto ao sair ("ef07 hi06" → "EF07HI06").
 * Devolve { conferir(): boolean, controle, mostrar(erro) } para `conferirCampos` no envio.
 */
export function conferirNaHora(controle, regra = () => '', { normalizar } = {}) {
  const erro = el('small', { classe: 'erro-campo', id: `erro-campo-${++campos}`, 'aria-live': 'polite', hidden: 'hidden' });
  controle.insertAdjacentElement('afterend', erro);
  let comErro = false;
  const mostrar = (mensagem) => {
    comErro = Boolean(mensagem);
    if (erro.textContent !== mensagem) erro.textContent = mensagem;
    erro.hidden = !mensagem;
    if (mensagem) {
      controle.setAttribute('aria-invalid', 'true');
      controle.setAttribute('aria-errormessage', erro.id);
    } else {
      controle.removeAttribute('aria-invalid');
      controle.removeAttribute('aria-errormessage');
    }
  };
  const conferir = () => {
    if (normalizar && controle.value !== normalizar(controle.value)) controle.value = normalizar(controle.value);
    mostrar(regra(controle.value));
    return !comErro;
  };
  controle.addEventListener('blur', (e) => {
    // indo para um botão ou link: quem confere é o envio (a mensagem empurraria o botão e o clique se perderia)
    if (e.relatedTarget?.closest?.('button, a')) return;
    setTimeout(() => { if (controle.isConnected && document.activeElement !== controle) conferir(); }, 150);
  });
  controle.addEventListener('input', () => { if (comErro) mostrar(regra(controle.value)); });
  controle.addEventListener('change', () => { if (comErro) mostrar(regra(controle.value)); });
  return { conferir, controle, mostrar };
}
/** No envio: confere todos (mostra todos os erros de uma vez) e leva o foco ao primeiro com problema. */
export function conferirCampos(...lista) {
  const ruins = lista.filter((c) => !c.conferir());
  ruins[0]?.controle.focus();
  return !ruins.length;
}

export function seletor(opcoes, valor) {
  const s = el('select');
  for (const [v, t] of opcoes) s.append(el('option', { value: v, texto: t, selected: String(v) === String(valor ?? '') ? 'selected' : null }));
  return s;
}

/** Seletor com grupos: [{ rotulo, opcoes: [[valor, texto]] }]. `vazio` = [valor, texto] no topo. */
export function seletorAgrupado(grupos, valor, { vazio } = {}) {
  const s = el('select');
  const opcao = ([v, t]) => el('option', { value: v, texto: t, selected: String(v) === String(valor ?? '') ? 'selected' : null });
  if (vazio) s.append(opcao(vazio));
  for (const g of grupos) s.append(el('optgroup', { label: g.rotulo }, g.opcoes.map(opcao)));
  return s;
}

/** Séries agrupadas por etapa (6º ao 9º ano; 1ª a 3ª série). */
export const gruposDeSeries = (etapas = ETAPAS) => etapas.map((e) => ({ rotulo: e.nome, opcoes: e.series.map((n) => [String(n), rotuloSerie(n)]) }));
export const seletorSerie = (valor, opcoes = {}) => seletorAgrupado(gruposDeSeries(), valor, opcoes);

/** Matérias de uma etapa (ou todas, agrupadas por etapa, quando não há etapa). */
export function opcoesDeMaterias(etapa) {
  return materiasDaEtapa(etapa).map((m) => [m.id, nomeMateria(m.id, etapa)]);
}
export function seletorMateria(etapa, valor, { vazio } = {}) {
  if (etapa) return seletor([...(vazio ? [vazio] : []), ...opcoesDeMaterias(etapa)], valor);
  return seletor([...(vazio ? [vazio] : []), ...MATERIAS.map((m) => [m.id, nomeMateria(m.id)])], valor);
}

/** "7º ano · História" (aulas antigas, sem matéria, eram de Matemática). */
export const rotuloAula = (a) => `${rotuloSerie(a.serie)} · ${nomeMateria(a.materia || 'matematica', a.etapa || etapaDaSerie(a.serie))}`;

export const NIVEIS = [['regular', 'Regular'], ['reforco', 'Reforço'], ['avancado', 'Avançado'], ['inclusao', 'Inclusão (DUA)']];
export const rotuloNivel = (n) => (NIVEIS.find(([v]) => v === n) || NIVEIS[0])[1];

export const dataCurta = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Manaus' }) : '');

/** Mostra o erro na área indicada (sem travar a tela). Com `tentar`, oferece "Tentar de novo". */
export function mostrarErro(alvo, erro, tentar = null) {
  alvo.removeAttribute('aria-busy');
  if (alvo.dataset) delete alvo.dataset.pronta;
  substituir(alvo,
    el('p', { classe: 'erro', role: 'alert', texto: erro?.message || String(erro) }),
    tentar ? botao('Tentar de novo', ocupado('Tentando…', async () => tentar())) : null);
}

// ---------- esperas longas: progresso e prazo ----------
/** Repete `fn` enquanto `no` estiver na página (para sozinho quando a tela muda). */
function enquantoVisivel(no, ms, fn) {
  const id = setInterval(() => { if (no.isConnected) fn(); else clearInterval(id); }, ms);
}

/** Barra com texto que se atualiza sozinha. `medir()` devolve { feitas, total, texto }. */
export function barraDeAndamento(medir) {
  const barra = el('progress');
  const texto = el('span', { classe: 'meta' });
  const atualizar = () => {
    const m = medir();
    barra.max = Math.max(1, m.total);
    barra.value = m.feitas;
    barra.setAttribute('aria-label', `Progresso: ${m.feitas} de ${m.total}`);
    texto.textContent = m.texto;
  };
  atualizar();
  const elemento = el('div', { classe: 'andamento' }, [barra, texto]);
  enquantoVisivel(elemento, 2000, atualizar);
  return { elemento, atualizar };
}
/** Progresso real de uma tarefa do servidor (etapas concluídas) com o tempo que falta. */
export const andamentoDaTarefa = (tarefa) => barraDeAndamento(() => progressoDaTarefa(tarefa)).elemento;

/** Espera de um pedido só, com contagem regressiva; se estourar, a frase muda. O leitor de tela ouve só `texto`. */
export function esperaComPrazo(texto, segundos) {
  const inicio = Date.now();
  const falta = el('span', { 'aria-hidden': 'true' });
  const atualizar = () => { falta.textContent = ` ${estimarEspera({ segPorParte: segundos, desdeUltima: (Date.now() - inicio) / 1000 }).texto}`; };
  atualizar();
  const elemento = el('p', { classe: 'espera' }, [el('strong', { role: 'status', texto }), falta]);
  enquantoVisivel(elemento, 1000, atualizar);
  return elemento;
}

// ---------- esqueletos: o desenho da tela aparece antes dos dados ----------
const osso = (classe = '') => el('span', { classe: `osso ${classe}` });
const FORMAS = {
  cartoes: () => el('div', { classe: 'cartao' }, [osso('osso-curto'), osso('osso-titulo'), osso(), osso('osso-chips'), osso('osso-medio')]),
  habilidades: () => el('div', { classe: 'osso-caixa' }, [osso(), osso('osso-medio')]),
  questoes: () => el('div', { classe: 'cartao questao-banco' }, [osso('osso-medio'), osso(), osso(), osso('osso-curto')]),
  aula: () => el('div', {}, [
    el('div', { classe: 'cartao cabecalho-aula' }, el('div', { classe: 'osso-coluna' }, [osso('osso-curto'), osso('osso-titulo'), osso('osso-medio')])),
    osso('osso-faixa'),
    el('div', { classe: 'cartao osso-pagina' }, [osso('osso-titulo'), osso('osso-medio'), osso(), osso(), osso('osso-medio'), osso('osso-bloco'), osso(), osso('osso-medio')]),
  ]),
  painel: () => el('div', {}, [osso('osso-titulo'), osso('osso-medio'), el('div', { classe: 'numeros' }, [1, 2, 3].map(() => el('div', { classe: 'numero' }, [osso('osso-titulo'), osso()]))), el('div', { classe: 'cartao osso-pagina' }, [osso('osso-titulo'), osso(), osso(), osso(), osso('osso-medio')])]),
};
/** Esqueleto com a forma da tela final (evita tela branca e salto de layout). O leitor de tela ouve só `texto`. */
export function esqueleto(forma, quantos = 1, texto = 'Carregando…') {
  return el('div', { classe: `esqueleto esqueleto-${forma}`, role: 'status' }, [
    el('span', { classe: 'so-leitor', texto }),
    ...Array.from({ length: quantos }, () => { const f = FORMAS[forma](); f.setAttribute('aria-hidden', 'true'); return f; }),
  ]);
}

/** Lista começando a carregar: na 1ª vez, esqueleto; depois (filtro, busca), os itens atuais ficam esmaecidos até a resposta. */
export function listaCarregando(lista, forma, quantos, texto) {
  if (lista.dataset.pronta) lista.setAttribute('aria-busy', 'true');
  else substituir(lista, esqueleto(forma, quantos, texto));
}
/** Troca o conteúdo da lista pela resposta. */
export function listaPronta(lista, ...itens) {
  lista.dataset.pronta = '1';
  lista.removeAttribute('aria-busy');
  return substituir(lista, ...itens);
}
