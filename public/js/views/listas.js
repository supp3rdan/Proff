// Telas de listas e cadastros: nova aula, minhas aulas, turmas, bimestre,
// banco de questões e comunidade.

import { get, post, patch, del } from '../api.js?v=__VERSAO__';
import { acompanharTarefa, sessao } from '../sessao.js?v=__VERSAO__';
import {
  el, substituir, botao, rotular, ocupado, executarNoBotao, avisarDesfeito, conferirNaHora, conferirCampos, maisOpcoes, aviso, confirmar, campo, seletor, NIVEIS, rotuloNivel, dataCurta,
  renderizarMatematica, esqueleto, listaCarregando, listaPronta, andamentoDaTarefa, mostrarErro, janela, seletorSerie, seletorMateria, opcoesDeMaterias, rotuloAula,
} from '../ui.js?v=__VERSAO__';
import {
  montarDocumentoPlanejamento, nomeArquivoPlanejamento, removerPastasDoZip, COMPETENCIAS_GERAIS, competenciasEspecificas, ehAnual,
} from '../../core/planejamento-docx.js?v=__VERSAO__';
import { regraTexto, regraInteiro, lerInteiro, semAcento, normalizarCodigoBncc } from '../../core/campos.js?v=__VERSAO__';
import { lerPreferencias, guardarPreferencias, bimestreDoMes } from '../../core/preferencias.js?v=__VERSAO__';
import { criarContadorDeRequisicoes, criarOtimista, estagioDaTarefa } from '../../core/assincrono.js?v=__VERSAO__';
import { contagem, plural } from '../../core/texto.js?v=__VERSAO__';
import { assuntosSugeridos } from '../../core/assuntos.js?v=__VERSAO__';
import {
  ETAPAS, etapaPorId, etapaDaSerie, rotuloSerie, nomeMateria, materiaNaEtapa, parteDisponivel, partesEmPreparo, MATERIA_PADRAO,
} from '../../core/catalogo.js?v=__VERSAO__';

const ROTULO_PARTE = { plano: 'Plano', slides: 'Slides', prova: 'Avaliação', interativa: 'Interativa' };
const BIMESTRES = [['', '—'], ['1', '1º bimestre'], ['2', '2º bimestre'], ['3', '3º bimestre'], ['4', '4º bimestre']];

// última série e matéria usadas por este professor neste navegador
const ultimaEscolha = () => { try { return lerPreferencias(localStorage, sessao.usuario?.id); } catch { return {}; } };
const lembrarEscolha = (escolha) => { try { guardarPreferencias(localStorage, sessao.usuario?.id, escolha); } catch { /* sem armazenamento */ } };

const vazio = (texto) => el('p', { classe: 'vazio', texto });

/** Partes da aula: feitas, a fazer e (nas matérias novas) em preparação. */
function chips(tem, materia) {
  return el('div', { classe: 'chips-status' }, Object.entries(ROTULO_PARTE).map(([k, r]) => (parteDisponivel(materia, k)
    ? el('span', { classe: `chip-status ${tem?.[k] ? 'feito' : ''}`, texto: `${tem?.[k] ? '✓' : '○'} ${r}` })
    : el('span', { classe: 'chip-status em-preparo', texto: `${r}: em breve` }))));
}

function cartaoAula(a, extra = []) {
  return el('a', { classe: 'cartao cartao-aula', href: `#/aula/${a.id}` }, [
    el('div', { classe: 'cartao-aula-topo' }, [
      el('span', { classe: 'meta', texto: `${rotuloAula(a)}${a.bimestre ? ` · ${a.bimestre}º bim.` : ''}` }),
      el('span', { classe: `selo-nivel nivel-${a.nivel}`, texto: rotuloNivel(a.nivel) }),
    ]),
    el('h2', { texto: a.titulo || a.assunto }),
    a.titulo && a.titulo !== a.assunto ? el('p', { classe: 'meta', texto: a.assunto }) : null,
    chips(a.tem, a.materia),
    el('p', { classe: 'meta', texto: `Atualizada em ${dataCurta(a.atualizado_em)}${a.publica ? ' · 🔗 link ativo' : ''}${a.comunidade ? ' · 🌎 comunidade' : ''}` }),
    ...extra,
  ]);
}

// ---------------------------------------------------------------------------
// Nova aula
// ---------------------------------------------------------------------------
const bnccEmCache = new Map();
/** Habilidades oficiais da BNCC da matéria na série (a API filtra; guardadas por sessão). */
async function habilidadesBncc(materia, serie) {
  const chave = `${materia}:${serie}`;
  if (!bnccEmCache.has(chave)) bnccEmCache.set(chave, get(`bncc?materia=${encodeURIComponent(materia)}&serie=${encodeURIComponent(serie)}`).catch((erro) => { bnccEmCache.delete(chave); throw erro; }));
  return bnccEmCache.get(chave);
}

/**
 * Escolha de até 3 habilidades da BNCC: filtro por texto, caixas de seleção e resumo do que foi marcado.
 * Devolve { elemento, carregar(materia, serie), valores() }.
 */
function escolhaDeHabilidades(iniciais = []) {
  const MAXIMO = 3;
  const marcadas = new Set(iniciais);
  let avisarMudanca = () => {};
  const filtro = el('input', { type: 'search', placeholder: 'Filtrar por código ou palavra (ex.: navegações)', autocomplete: 'off' });
  const lista = el('div', { classe: 'lista-habilidades', role: 'group', 'aria-label': 'Habilidades da BNCC' });
  const resumo = el('p', { classe: 'dica', 'aria-live': 'polite' });
  const fonte = el('small', { classe: 'dica' });
  let habilidades = [];
  const requisicoes = criarContadorDeRequisicoes(); // trocar de matéria/série rápido: só a última resposta vale

  function atualizarResumo() {
    avisarMudanca();
    resumo.textContent = marcadas.size
      ? `Escolhidas (${marcadas.size} de ${MAXIMO}): ${[...marcadas].join(', ')}`
      : `Opcional: escolha até ${MAXIMO}. Sem escolha, o Proff sugere as habilidades da lista oficial que combinam com o assunto.`;
    for (const caixa of lista.querySelectorAll('input[type=checkbox]')) caixa.disabled = !caixa.checked && marcadas.size >= MAXIMO;
  }
  function desenhar() {
    // aceita "navegacoes" sem acento e "ef07 hi-06" com espaço ou hífen
    const termo = semAcento(filtro.value);
    const codigo = normalizarCodigoBncc(filtro.value);
    const visiveis = habilidades.filter((h) => !termo || semAcento(h.texto).includes(termo) || (codigo && h.codigo.includes(codigo)));
    if (!habilidades.length) return substituir(lista, el('p', { classe: 'vazio', texto: 'Nenhuma habilidade da BNCC para esta matéria nesta série.' }));
    if (!visiveis.length) return substituir(lista, el('p', { classe: 'vazio', texto: 'Nenhuma habilidade com esse filtro.' }));
    substituir(lista, ...visiveis.map((h) => {
      const caixa = el('input', { type: 'checkbox', value: h.codigo, checked: marcadas.has(h.codigo) ? 'checked' : null });
      caixa.addEventListener('change', () => {
        if (caixa.checked) marcadas.add(h.codigo); else marcadas.delete(h.codigo);
        atualizarResumo();
      });
      return el('label', { classe: 'habilidade-opcao', title: h.texto }, [caixa, el('span', {}, [el('strong', { texto: h.codigo }), ` ${h.texto}`])]);
    }));
    atualizarResumo();
  }
  filtro.addEventListener('input', desenhar);

  async function carregar(materia, serie) {
    const id = requisicoes.proxima();
    substituir(lista, esqueleto('habilidades', 5, 'Carregando habilidades da BNCC…'));
    try {
      const r = await habilidadesBncc(materia, serie);
      if (!requisicoes.vigente(id)) return; // resposta de uma escolha anterior: ignora
      habilidades = r.habilidades;
      const validos = new Set(habilidades.map((h) => h.codigo));
      for (const c of [...marcadas]) if (!validos.has(c)) marcadas.delete(c);
      avisarMudanca();
      fonte.textContent = `Texto oficial: ${r.fonte.documento}, ${r.fonte.orgao}.`;
      desenhar();
    } catch (erro) {
      if (requisicoes.vigente(id)) mostrarErro(lista, erro, () => carregar(materia, serie));
    }
  }

  const elemento = el('fieldset', { classe: 'campo campo-inteiro grupo-habilidades' }, [
    el('legend', { texto: 'Habilidades da BNCC (até 3)' }),
    el('label', { classe: 'campo' }, [el('span', { texto: 'Filtrar habilidades' }), filtro]),
    lista, resumo, fonte,
  ]);
  return { elemento, carregar, valores: () => [...marcadas], aoMudar: (fn) => { avisarMudanca = fn; } };
}

/** Põe as turmas do professor no seletor, sem segurar a tela e sem mexer no que já está escolhido. Devolve as turmas. */
async function carregarTurmas(select, rotulo = (t) => t.nome) {
  try {
    const { turmas } = await get('turmas');
    const escolhida = select.value;
    for (const o of [...select.options].slice(1)) o.remove();
    select.append(...turmas.map((t) => el('option', { value: t.id, texto: rotulo(t) })));
    select.value = turmas.some((t) => t.id === escolhida) ? escolhida : '';
    return turmas;
  } catch (erro) {
    aviso(`As turmas não carregaram: ${erro.message}`, 'erro');
    return [];
  }
}

export async function telaNovaAula(alvo, ctx, preenchido = {}) {
  // o formulário aparece na hora; as turmas (opcionais) entram na lista quando chegarem
  let turmas = [];
  const ultima = preenchido.serie ? {} : ultimaEscolha();
  const serieInicial = String(preenchido.serie || ultima.serie || '');
  const etapaInicial = preenchido.etapa || etapaDaSerie(serieInicial) || 'medio';
  const turma = seletor([['', 'Sem turma'], ...(preenchido.turma_id ? [[preenchido.turma_id, 'Turma do planejamento']] : [])], preenchido.turma_id || '');
  carregarTurmas(turma, (t) => `${t.nome} (${rotuloSerie(t.serie)})`).then((r) => { turmas = r; });
  const etapa = seletor(ETAPAS.map((e) => [e.id, `${e.curto} (${rotuloSerie(e.series[0])} a ${rotuloSerie(e.series.at(-1))})`]), etapaInicial);
  const serie = el('select');
  const materia = el('select');
  const habilidades = escolhaDeHabilidades(preenchido.habilidades || []);
  const assunto = el('input', { list: 'lista-assuntos', required: true, maxlength: 150, autocomplete: 'off', placeholder: 'Escolha da lista ou digite', value: preenchido.assunto || '' });
  const listaAssuntos = el('datalist', { id: 'lista-assuntos' });
  // aviso não bloqueante: assunto sem relação com a BNCC da matéria na série (só no Fundamental 2; ver bncc.js)
  const avisoAssunto = el('p', { classe: 'aviso aviso-atencao', role: 'status', hidden: 'hidden' });
  const consultasDoAssunto = criarContadorDeRequisicoes();
  let esperaAssunto;
  async function conferirAssunto() {
    const id = consultasDoAssunto.proxima();
    const texto = assunto.value.trim();
    if (texto.length < 4) { avisoAssunto.hidden = true; return; }
    try {
      const { relacao } = await get(`bncc?materia=${encodeURIComponent(materia.value)}&serie=${encodeURIComponent(serie.value)}&assunto=${encodeURIComponent(texto)}`);
      if (!consultasDoAssunto.vigente(id)) return;
      avisoAssunto.hidden = !relacao.avisar;
      if (relacao.avisar) {
        const onde = relacao.outrasSeries.length ? ` Ele aparece em: ${relacao.outrasSeries.map((s) => rotuloSerie(s)).join(', ')}.` : '';
        avisoAssunto.textContent = `Este assunto não aparece na BNCC do ${rotuloSerie(serie.value)} de ${nomeMateria(materia.value, etapa.value)}: confira a série.${onde} Você pode gerar a aula mesmo assim.`;
      }
    } catch {
      if (consultasDoAssunto.vigente(id)) avisoAssunto.hidden = true; // o aviso é só uma ajuda: erro não atrapalha
    }
  }
  const agendarConferencia = () => { clearTimeout(esperaAssunto); esperaAssunto = setTimeout(conferirAssunto, 450); };
  assunto.addEventListener('input', agendarConferencia);
  const emPreparo = el('p', { classe: 'aviso aviso-info campo-inteiro', role: 'status' });

  function preencherSeries(valor) {
    const e = etapaPorId(etapa.value);
    substituir(serie, ...e.series.map((n) => el('option', { value: String(n), texto: rotuloSerie(n), selected: String(n) === String(valor) ? 'selected' : null })));
  }
  function preencherMaterias(valor) {
    const atual = materiaNaEtapa(valor, etapa.value) ? valor : MATERIA_PADRAO;
    substituir(materia, ...opcoesDeMaterias(etapa.value).map(([v, txt]) => el('option', { value: v, texto: txt, selected: v === atual ? 'selected' : null })));
  }
  function aoMudarMateriaOuSerie() {
    substituir(listaAssuntos, ...assuntosSugeridos(materia.value, serie.value).map((a) => el('option', { value: a })));
    assunto.placeholder = `Escolha da lista ou digite, ex.: ${assuntosSugeridos(materia.value, serie.value)[0] || 'o tema da aula'}`;
    const faltam = partesEmPreparo(materia.value);
    emPreparo.hidden = !faltam.length;
    emPreparo.textContent = faltam.length
      ? `Em ${nomeMateria(materia.value, etapa.value)}, o Proff já gera o plano de aula completo. ${faltam.map((x) => ROTULO_PARTE[x]).join(', ')}: em preparação.`
      : '';
    habilidades.carregar(materia.value, serie.value);
    agendarConferencia();
  }
  preencherSeries(serieInicial);
  preencherMaterias(preenchido.materia || ultima.materia || MATERIA_PADRAO);
  etapa.addEventListener('change', () => { preencherSeries(''); preencherMaterias(materia.value); aoMudarMateriaOuSerie(); });
  serie.addEventListener('change', aoMudarMateriaOuSerie);
  materia.addEventListener('change', aoMudarMateriaOuSerie);
  turma.addEventListener('change', () => {
    const t = turmas.find((x) => x.id === turma.value);
    if (!t) return;
    etapa.value = t.etapa || etapaDaSerie(t.serie);
    preencherSeries(t.serie);
    preencherMaterias(t.materias?.length ? t.materias[0] : materia.value);
    aoMudarMateriaOuSerie();
  });
  aoMudarMateriaOuSerie();

  const nivel = seletor(NIVEIS, preenchido.nivel || 'regular');
  const bimestre = seletor(BIMESTRES, preenchido.bimestre || '');
  const observacoes = el('textarea', { rows: 3, maxlength: 1500, placeholder: 'Ex.: 1 aula de 50 min, exemplos do bairro, prova com 10 questões, turma com dificuldade de leitura...' });
  observacoes.value = preenchido.observacoes || '';
  const enviar = el('button', { type: 'submit', classe: 'botao botao-primario', texto: 'Gerar plano de aula' });

  // só o essencial à vista; o resto tem um padrão que serve para a maioria das aulas, dito no resumo
  const opcoes = maisOpcoes('Mais opções', [
    habilidades.elemento,
    campo('Nível da turma', nivel, 'Reforço, avançado ou inclusão adaptam a linguagem e as atividades.'),
    campo('Bimestre', bimestre),
    el('div', { classe: 'campo-inteiro' }, campo('Como você gostaria da aula? (opcional)', observacoes)),
  ], () => {
    const marcadas = habilidades.valores();
    return [
      marcadas.length ? `BNCC: ${marcadas.join(', ')}` : 'BNCC: o Proff sugere as habilidades',
      `nível ${rotuloNivel(nivel.value)}`,
      bimestre.value ? `${bimestre.value}º bimestre` : '',
      observacoes.value.trim() ? 'com seus pedidos' : '',
    ].filter(Boolean).join(' · ');
  });
  habilidades.aoMudar(opcoes.atualizar);

  const form = el('form', { classe: 'cartao formulario' }, [
    el('h2', { classe: 'campo-inteiro', texto: preenchido.sequencia_id ? `Aula ${preenchido.ordem} da sequência do bimestre` : 'Nova aula' }),
    campo('Turma (opcional)', turma, 'Preenche etapa, série e matéria.'),
    campo('Etapa', etapa),
    campo('Série', serie),
    campo('Matéria', materia),
    el('div', { classe: 'campo-inteiro' }, [campo('Assunto', assunto), listaAssuntos, avisoAssunto]),
    opcoes.elemento,
    emPreparo,
    el('div', { classe: 'campo-inteiro' }, enviar),
  ]);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!conferirCampos(campoAssunto)) return;
    return executarNoBotao(enviar, 'Criando…', async () => {
      try {
        const { aula } = await post('aulas', {
          etapa: etapa.value, serie: serie.value, materia: materia.value, habilidades: habilidades.valores(),
          assunto: assunto.value.trim(), nivel: nivel.value, turma_id: turma.value || null, bimestre: bimestre.value || null,
          observacoes: observacoes.value.trim(), sequencia_id: preenchido.sequencia_id || null, ordem: preenchido.ordem || null,
        });
        lembrarEscolha({ serie: serie.value, materia: materia.value });
        ctx.navegar(`#/aula/${aula.id}`);
      } catch (erro) {
        aviso(erro.message, 'erro');
      }
    });
  });
  form.noValidate = true; // as mensagens ficam junto do campo
  const campoAssunto = conferirNaHora(assunto, regraTexto('Informe o assunto da aula.'));
  substituir(alvo, form);
}

// ---------------------------------------------------------------------------
// Minhas aulas (biblioteca)
// ---------------------------------------------------------------------------
export async function telaAulas(alvo) {
  const turma = seletor([['', 'Todas as turmas']], '');
  carregarTurmas(turma);
  const materia = seletorMateria(null, '', { vazio: ['', 'Todas as matérias'] });
  const bimestre = seletor([['', 'Todos os bimestres'], ...BIMESTRES.slice(1)], '');
  const busca = el('input', { type: 'search', placeholder: 'Buscar por assunto ou título' });
  const lista = el('div', { classe: 'grade-cartoes' });

  const requisicoes = criarContadorDeRequisicoes(); // digitar rápido na busca: só a última resposta vale
  async function carregar() {
    const id = requisicoes.proxima();
    listaCarregando(lista, 'cartoes', 6, 'Carregando suas aulas…');
    const q = new URLSearchParams();
    if (turma.value) q.set('turma', turma.value);
    if (materia.value) q.set('materia', materia.value);
    if (bimestre.value) q.set('bimestre', bimestre.value);
    if (busca.value.trim()) q.set('busca', busca.value.trim());
    try {
      const { aulas } = await get(`aulas?${q}`);
      if (!requisicoes.vigente(id)) return;
      if (!aulas.length) return listaPronta(lista, q.toString() ? semResultado() : primeiroAcesso());
      listaPronta(lista, ...aulas.map((a) => cartaoAula(a)));
    } catch (erro) {
      if (requisicoes.vigente(id)) mostrarErro(lista, erro, carregar);
    }
  }
  /** Biblioteca vazia sem filtros: guia de 3 passos para o primeiro acesso. */
  function primeiroAcesso() {
    const passo = (n, titulo, texto) => el('li', { classe: 'passo-guia' }, [el('span', { classe: 'passo-numero', 'aria-hidden': 'true', texto: String(n) }), el('div', {}, [el('strong', { texto: titulo }), el('p', { texto })])]);
    return el('section', { classe: 'cartao guia-inicio', 'aria-labelledby': 'titulo-guia' }, [
      el('h2', { id: 'titulo-guia', texto: 'Sua primeira aula em 3 passos' }),
      el('ol', { classe: 'passos-guia' }, [
        passo(1, 'Crie a aula', 'Escolha etapa, série e matéria, marque até 3 habilidades da BNCC (opcional) e escreva o assunto. O plano de aula sai em instantes.'),
        passo(2, 'Gere o resto', 'Na aula, gere os slides, a avaliação com gabarito conferido e a aula interativa. Tudo é editável: revise antes de usar em sala.'),
        passo(3, 'Use com a turma', 'Apresente os slides ou baixe o .pptx, imprima a prova e mande o link da aula interativa aos alunos (os resultados chegam para você).'),
      ]),
      el('div', { classe: 'acoes acoes-esquerda' }, [
        el('a', { classe: 'botao botao-primario', href: '#/nova', texto: 'Criar minha primeira aula' }),
        el('a', { classe: 'botao', href: '#/turmas', texto: 'Cadastrar uma turma (opcional)' }),
      ]),
    ]);
  }
  /** Biblioteca vazia por causa dos filtros: diz isso e oferece limpar. */
  function semResultado() {
    return el('div', {}, [
      vazio('Nenhuma aula com esses filtros.'),
      botao('Limpar filtros', () => { turma.value = ''; materia.value = ''; bimestre.value = ''; busca.value = ''; carregar(); }),
    ]);
  }

  let espera;
  busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(carregar, 300); });
  turma.addEventListener('change', carregar);
  materia.addEventListener('change', carregar);
  bimestre.addEventListener('change', carregar);

  substituir(alvo,
    el('div', { classe: 'titulo-tela' }, [el('h1', { texto: 'Minhas aulas' }), el('a', { classe: 'botao botao-primario', href: '#/nova', texto: '+ Nova aula' })]),
    el('div', { classe: 'filtros' }, [campo('Turma', turma), campo('Matéria', materia), campo('Bimestre', bimestre), campo('Buscar', busca)]),
    lista
  );
  carregar();
}

// ---------------------------------------------------------------------------
// Turmas e painel de desempenho
// ---------------------------------------------------------------------------
/** "8 aulas" → "8"; sem número único, deixa como está (a regra explica o erro). */
const inteiroOuIgual = (v) => (Number.isNaN(lerInteiro(v)) ? v : String(lerInteiro(v)));

export async function telaTurmas(alvo) {
  const nome = el('input', { maxlength: 80, required: true, placeholder: 'Ex.: 7º B — manhã' });
  const serie = seletorSerie(ultimaEscolha().serie || '1');
  const ano = el('input', { inputmode: 'numeric', autocomplete: 'off', value: new Date().getFullYear() });
  const materias = el('div', { classe: 'opcoes-materias' });
  const desenharMaterias = () => {
    const marcadas = new Set([...materias.querySelectorAll('input:checked')].map((c) => c.value));
    substituir(materias, ...opcoesDeMaterias(etapaDaSerie(serie.value)).map(([v, txt]) => el('label', { classe: 'opcao-materia' }, [
      el('input', { type: 'checkbox', value: v, checked: marcadas.has(v) ? 'checked' : null }), ` ${txt}`,
    ])));
  };
  serie.addEventListener('change', desenharMaterias);
  desenharMaterias();
  const lista = el('div', { classe: 'grade-cartoes' });

  async function carregar() {
    listaCarregando(lista, 'cartoes', 3, 'Carregando suas turmas…');
    try {
      const { turmas } = await get('turmas');
      if (!turmas.length) return listaPronta(lista, vazio('Nenhuma turma ainda. Cadastre acima para organizar as aulas e ver o desempenho dos alunos.'));
      listaPronta(lista, ...turmas.map((t) => el('div', { classe: 'cartao' }, [
        el('h3', { texto: t.nome }),
        el('p', { classe: 'meta', texto: `${rotuloSerie(t.serie)} · ${t.ano_letivo} · ${contagem(t.aulas, 'aula')}` }),
        t.materias?.length ? el('p', { classe: 'meta', texto: t.materias.map((m) => nomeMateria(m, t.etapa)).join(', ') }) : null,
        el('div', { classe: 'acoes acoes-esquerda' }, [
          el('a', { classe: 'botao botao-primario', href: `#/turma/${t.id}`, texto: 'Ver desempenho' }),
          botao('Excluir', ocupado('Excluindo…', async () => {
            if (!(await confirmar(`Excluir a turma "${t.nome}"? As aulas continuam na sua biblioteca, sem turma.`, 'Excluir'))) return;
            await del(`turmas/${t.id}`).then(carregar, (erro) => aviso(erro.message, 'erro'));
          }), 'botao botao-perigo'),
        ]),
      ])));
    } catch (erro) {
      mostrarErro(lista, erro, carregar);
    }
  }

  const form = el('form', { classe: 'cartao formulario formulario-linha' }, [
    campo('Nome da turma', nome), campo('Série', serie), campo('Ano letivo', ano),
    el('fieldset', { classe: 'campo campo-inteiro' }, [el('legend', { texto: 'Matérias que você dá nesta turma (opcional)' }), materias]),
    el('button', { type: 'submit', classe: 'botao botao-primario', texto: 'Cadastrar turma' }),
  ]);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!conferirCampos(campoNome, campoAno)) return;
    return executarNoBotao(form.querySelector('button[type=submit]'), 'Cadastrando…', async () => {
      try {
        await post('turmas', {
          nome: nome.value.trim(), etapa: etapaDaSerie(serie.value), serie: serie.value, ano_letivo: lerInteiro(ano.value),
          materias: [...materias.querySelectorAll('input:checked')].map((c) => c.value),
        });
        nome.value = '';
        aviso('Turma cadastrada.');
        carregar();
      } catch (erro) {
        aviso(erro.message, 'erro');
      }
    });
  });
  form.noValidate = true;
  const campoNome = conferirNaHora(nome, regraTexto('Informe o nome da turma.'));
  const campoAno = conferirNaHora(ano, regraInteiro(2000, 2100, 'Informe um ano entre 2000 e 2100.'), { normalizar: inteiroOuIgual });
  substituir(alvo, el('h1', { texto: 'Turmas' }), form, el('h2', { texto: 'Turmas cadastradas' }), lista);
  carregar();
}

export async function telaPainelTurma(alvo, turmaId) {
  substituir(alvo, esqueleto('painel', 1, 'Carregando o desempenho da turma…'));
  try {
    const { turma, aulas, habilidades = [] } = await get(`turmas/${turmaId}/painel`);
    const comEnvios = aulas.filter((a) => a.resumo.envios);
    const media = comEnvios.length ? comEnvios.reduce((s, a) => s + a.resumo.media, 0) / comEnvios.length : null;
    const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)}%`);
    substituir(alvo,
      el('a', { href: '#/turmas', classe: 'voltar', texto: '← Turmas' }),
      el('h1', { texto: turma.nome }),
      el('p', { classe: 'meta', texto: `${rotuloSerie(turma.serie)} · ${turma.ano_letivo}${turma.materias?.length ? ` · ${turma.materias.map((m) => nomeMateria(m, turma.etapa)).join(', ')}` : ''}` }),
      el('div', { classe: 'numeros' }, [
        el('div', { classe: 'numero' }, [el('strong', { texto: String(aulas.length) }), el('span', { texto: plural(aulas.length, 'aula') })]),
        (() => { const n = comEnvios.reduce((s, a) => s + a.resumo.envios, 0); return el('div', { classe: 'numero' }, [el('strong', { texto: String(n) }), el('span', { texto: `${plural(n, 'envio')} dos alunos` })]); })(),
        el('div', { classe: 'numero' }, [el('strong', { texto: pct(media) }), el('span', { texto: 'média de acertos' })]),
      ]),
      aulas.length ? el('div', { classe: 'cartao' }, [
        el('h2', { texto: 'Desempenho por aula' }),
        el('table', { classe: 'tabela' }, [
          el('thead', {}, el('tr', {}, ['Aula', 'Bimestre', 'Envios', 'Média', 'Mais errado'].map((x) => el('th', { texto: x })))),
          el('tbody', {}, aulas.map((a) => el('tr', {}, [
            el('td', {}, el('a', { href: `#/aula/${a.id}`, texto: a.titulo })),
            el('td', { texto: a.bimestre ? `${a.bimestre}º` : '—' }),
            el('td', { texto: a.publica ? String(a.resumo.envios) : 'link desativado' }),
            el('td', { texto: pct(a.resumo.media) }),
            el('td', { texto: a.resumo.mais_errados[0] ? `${a.resumo.mais_errados[0].texto} (${Math.round(a.resumo.mais_errados[0].percentual * 100)}%)` : '—' }),
          ]))),
        ]),
        el('p', { classe: 'dica', texto: 'Os resultados vêm dos jogos da aula interativa aberta pelo link. Cada aluno informa só um apelido.' }),
      ]) : vazio('Nenhuma aula nesta turma. Escolha a turma ao criar uma aula ou na própria aula.'),
      habilidades.length ? el('div', { classe: 'cartao' }, [
        el('h2', { texto: 'Desempenho por habilidade da BNCC' }),
        el('table', { classe: 'tabela' }, [
          el('thead', {}, el('tr', {}, ['Habilidade', 'Aulas', 'Acerto'].map((x) => el('th', { texto: x })))),
          el('tbody', {}, habilidades.map((h) => el('tr', {}, [
            el('td', {}, [el('strong', { texto: h.codigo }), h.descricao ? el('p', { classe: 'dica', texto: h.descricao }) : null].filter(Boolean)),
            el('td', { texto: String(h.aulas) }),
            el('td', { texto: pct(h.percentual) }),
          ]))),
        ]),
        el('p', { classe: 'dica', texto: 'Soma das correções em lote das avaliações (aba "Correção e habilidades" de cada aula). As habilidades com menor acerto aparecem primeiro.' }),
      ]) : null,
    );
    renderizarMatematica(alvo);
  } catch (erro) {
    mostrarErro(alvo, erro, () => telaPainelTurma(alvo, turmaId));
  }
}

// ---------------------------------------------------------------------------
// Bimestre (sequências didáticas)
// ---------------------------------------------------------------------------
export async function telaBimestre(alvo) {
  let turmas = [];
  const ultima = ultimaEscolha();
  const serie = seletorSerie(ultima.serie || '1');
  const materia = el('select');
  const preencherMaterias = (valor) => {
    const etapa = etapaDaSerie(serie.value);
    const atual = materiaNaEtapa(valor, etapa) ? valor : MATERIA_PADRAO;
    substituir(materia, ...opcoesDeMaterias(etapa).map(([v, txt]) => el('option', { value: v, texto: txt, selected: v === atual ? 'selected' : null })));
  };
  preencherMaterias(ultima.materia || MATERIA_PADRAO);
  serie.addEventListener('change', () => preencherMaterias(materia.value));
  const turma = seletor([['', 'Sem turma']], '');
  carregarTurmas(turma).then((r) => { turmas = r; });
  turma.addEventListener('change', () => {
    const t = turmas.find((x) => x.id === turma.value);
    if (!t) return;
    serie.value = String(t.serie);
    preencherMaterias(t.materias?.[0] || materia.value);
  });
  const periodo = seletor([['bimestre', 'Um bimestre (com sequência de aulas)'], ['anual', 'Ano letivo (planejamento anual)']], 'bimestre');
  const bimestre = seletor(BIMESTRES, String(bimestreDoMes()));
  const quantidade = el('input', { inputmode: 'numeric', autocomplete: 'off', value: 8 });
  const campoBimestre = campo('Bimestre', bimestre);
  const campoQuantidade = campo('Quantidade de aulas', quantidade);
  const conteudos = el('textarea', { rows: 3, maxlength: 2000, required: true, placeholder: 'Ex.: Grandes navegações; Renascimento; Reformas religiosas' });
  const lista = el('div', { classe: 'grade-cartoes' });

  async function carregar() {
    listaCarregando(lista, 'cartoes', 3, 'Carregando os planejamentos…');
    try {
      const { sequencias } = await get('sequencias');
      if (!sequencias.length) return listaPronta(lista, vazio('Nenhuma sequência ainda.'));
      listaPronta(lista, ...sequencias.map((s) => el('a', { classe: 'cartao cartao-aula', href: `#/sequencia/${s.id}` }, [
        el('span', { classe: 'meta', texto: `${rotuloAula(s)}${ehAnual(s) ? ' · ano letivo' : s.bimestre ? ` · ${s.bimestre}º bimestre` : ''}` }),
        el('h3', { texto: s.titulo || 'Gerando…' }),
        el('p', { classe: 'meta', texto: ehAnual(s)
          ? `4 bimestres · ${contagem(Object.keys(s.detalhes?.bimestres_criados || {}).length, 'detalhado')}`
          : `${contagem(s.itens.length || s.quantidade, 'aula')} · ${contagem(s.itens.filter((i) => i.aula_id).length, 'criada')}` }),
      ])));
    } catch (erro) {
      mostrarErro(lista, erro, carregar);
    }
  }
  const form = el('form', { classe: 'cartao formulario' }, [
    el('p', { classe: 'campo-inteiro dica', texto: 'Bimestre: informe os conteúdos e o Proff monta uma sequência de aulas encadeadas; depois, gere cada aula com um clique. Ano letivo: os conteúdos do ano são distribuídos pelos 4 bimestres, com habilidades da BNCC; depois, detalhe cada bimestre.' }),
    campo('Período', periodo), campo('Turma', turma), campo('Série', serie), campo('Matéria', materia), campoBimestre, campoQuantidade,
    el('div', { classe: 'campo-inteiro' }, campo('Conteúdos do período', conteudos)),
    el('div', { classe: 'campo-inteiro' }, el('button', { type: 'submit', classe: 'botao botao-primario', texto: 'Planejar o bimestre' })),
  ]);
  const enviar = form.querySelector('button[type=submit]');
  const ajustarPeriodo = () => {
    const anual = periodo.value === 'anual';
    campoBimestre.hidden = anual;
    campoQuantidade.hidden = anual;
    enviar.textContent = anual ? 'Planejar o ano letivo' : 'Planejar o bimestre';
    conteudos.placeholder = anual ? 'Ex.: todos os conteúdos do ano, separados por ponto e vírgula' : 'Ex.: Grandes navegações; Renascimento; Reformas religiosas';
  };
  periodo.addEventListener('change', ajustarPeriodo);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const anual = periodo.value === 'anual';
    if (!conferirCampos(...(anual ? [] : [conferirQuantidade]), conferirConteudos)) return;
    return executarNoBotao(enviar, anual ? 'Planejando o ano…' : 'Planejando…', async () => {
      try {
        const { sequencia } = await post('sequencias', {
          etapa: etapaDaSerie(serie.value), serie: serie.value, materia: materia.value, turma_id: turma.value || null,
          ...(anual ? { abrangencia: 'anual' } : { bimestre: bimestre.value || null, quantidade: lerInteiro(quantidade.value) }), conteudos: conteudos.value.trim(),
        });
        lembrarEscolha({ serie: serie.value, materia: materia.value });
        location.hash = `#/sequencia/${sequencia.id}`;
      } catch (erro) {
        aviso(erro.message, 'erro');
      }
    });
  });
  form.noValidate = true;
  const conferirQuantidade = conferirNaHora(quantidade, regraInteiro(2, 20, 'Escolha de 2 a 20 aulas.'), { normalizar: inteiroOuIgual });
  const conferirConteudos = conferirNaHora(conteudos, regraTexto('Informe os conteúdos do período.', 3));
  substituir(alvo, el('h1', { texto: 'Planejar o bimestre ou o ano' }), form, el('h2', { texto: 'Planejamentos salvos' }), lista);
  carregar();
}

// ---------- planejamento detalhado e documento .docx ----------
const DOCX_JS = 'https://cdn.jsdelivr.net/npm/docx@9.8.1/dist/index.iife.js';

async function bibliotecaDocx() {
  if (window.docx?.Packer) return window.docx;
  await new Promise((ok, falha) => {
    const s = el('script', { src: DOCX_JS });
    s.onload = ok;
    s.onerror = () => falha(new Error('Não foi possível carregar o gerador de .docx. Confira a conexão e tente de novo.'));
    document.head.append(s);
  });
  return window.docx;
}

async function baixarDocx(s) {
  const docx = await bibliotecaDocx();
  const bruto = new Uint8Array(await (await docx.Packer.toBlob(montarDocumentoPlanejamento(docx, s))).arrayBuffer());
  const blob = new Blob([removerPastasDoZip(bruto)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nomeArquivoPlanejamento(s) });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Janela com professor, escola e turma (vão para o cabeçalho do documento e ficam salvos). */
function abrirDownloadDocx(s, turmaNome, aoSalvar) {
  const cab = s.detalhes?.cabecalho || {};
  const professor = el('input', { type: 'text', maxlength: 120, value: cab.professor || '', autocomplete: 'name' });
  const escola = el('input', { type: 'text', maxlength: 160, value: cab.escola || '' });
  const turma = el('input', { type: 'text', maxlength: 60, value: cab.turma || turmaNome || '' });
  const msg = el('p', { classe: 'dica', texto: 'Esses dados aparecem no cabeçalho do documento. Todos são opcionais e ficam salvos para a próxima vez.' });
  const j = janela('Baixar planejamento (.docx)', [campo('Professor(a)', professor), campo('Escola', escola), campo('Turma', turma), msg], {
    acoes: [
      botao('Cancelar', () => j.fechar()),
      botao('Baixar .docx', async (ev) => {
        const b = ev.currentTarget;
        b.disabled = true;
        const cabecalho = { professor: professor.value.trim(), escola: escola.value.trim(), turma: turma.value.trim() };
        let doc = { ...s, detalhes: { ...(s.detalhes || {}), cabecalho } };
        try {
          doc = (await patch(`sequencias/${s.id}`, cabecalho)).sequencia;
          aoSalvar?.(doc);
        } catch (erro) {
          aviso(`O documento foi gerado, mas o cabeçalho não foi salvo: ${erro.message}`, 'erro');
        }
        try {
          await baixarDocx(doc);
          j.fechar();
          aviso('Planejamento baixado. Abra no Word, LibreOffice ou Google Docs para editar.');
        } catch (erro) {
          msg.textContent = erro.message;
          msg.className = 'erro';
          b.disabled = false;
        }
      }, 'botao botao-primario'),
    ],
  });
  professor.focus();
}

function secaoPlanejamento(p) {
  const bloco = (titulo, conteudo) => el('div', { classe: 'cartao bloco-planejamento' }, [el('h3', { texto: titulo }), ...conteudo]);
  const lista = (itens, classe = '') => el('ul', { classe }, itens.map((t) => el('li', { texto: t })));
  return el('section', { classe: 'planejamento', 'aria-label': 'Planejamento detalhado' }, [
    p.ementa ? el('p', { classe: 'ementa' }, [el('strong', { texto: 'Ementa: ' }), p.ementa]) : null,
    el('div', { classe: 'grade-planejamento' }, [
      bloco('Habilidades (BNCC)', p.habilidades.length
        ? p.habilidades.map((h) => el('p', { classe: 'habilidade' }, [el('strong', { texto: `${h.codigo} ` }), h.descricao]))
        : [vazio('Nenhuma habilidade da lista oficial foi escolhida.')]),
      bloco('Objetivos de aprendizagem', [lista(p.objetivos, 'lista-check')]),
      bloco('Conteúdos', p.conteudos.flatMap((c) => [el('p', { classe: 'tema', texto: c.tema }), lista(c.topicos, 'lista-check')])),
    ]),
    el('div', { classe: 'grade-planejamento grade-planejamento-2' }, [
      bloco('Competências', [
        el('p', { classe: 'meta', texto: 'Gerais' }),
        lista(p.competencias_gerais.map((n) => `${n}. ${COMPETENCIAS_GERAIS[n]}`), 'lista-simples'),
        ...(() => {
          const esp = competenciasEspecificas(p);
          return esp.itens.length ? [el('p', { classe: 'meta', texto: `Específicas de ${esp.area}` }), lista(esp.itens.map(([n, txt]) => `${n}. ${txt}`), 'lista-simples')] : [];
        })(),
      ]),
      bloco('Avaliação', [lista(p.avaliacao, 'lista-check'), p.recuperacao ? el('p', { texto: `Recuperação: ${p.recuperacao}` }) : null]),
    ]),
  ]);
}

export async function telaSequencia(alvo, seqId, ctx) {
  substituir(alvo, esqueleto('painel', 1, 'Carregando o planejamento…'));
  let parar = null;
  /** Acompanha a tarefa e redesenha a tela a cada mudança de ESTÁGIO (ex.: sequência pronta → planejamento detalhado), não só no fim. */
  function seguir(tarefaId, inicial = null) {
    let estagio = inicial ? estagioDaTarefa(inicial) : '';
    parar = acompanharTarefa(tarefaId, (t) => {
      const fim = ['pronta', 'erro'].includes(t.status);
      if (!fim) {
        const novo = estagioDaTarefa(t);
        if (novo === estagio) return;
        estagio = novo;
        desenhar();
        return;
      }
      parar = null;
      const falha = t.etapas?.find((e) => e.situacao === 'erro');
      if (falha) aviso(`${falha.rotulo}: ${falha.detalhe || 'não foi possível gerar.'}`, 'erro');
      desenhar();
    });
  }
  async function desenhar() {
    try {
      const { sequencia: s, tarefas } = await get(`sequencias/${seqId}`);
      const ativa = tarefas.find((t) => ['pendente', 'rodando'].includes(t.status));
      if (ehAnual(s)) {
        desenharAnual(s, ativa);
        if (ativa && !parar) seguir(ativa.id, ativa);
        return;
      }
      const p = s.detalhes?.planejamento;
      const etapaAtual = ativa?.etapas?.find((e) => e.situacao !== 'pronto');
      let turmaNome = '';
      if (s.turma_id) turmaNome = (await get('turmas').catch(() => ({ turmas: [] }))).turmas.find((t) => t.id === s.turma_id)?.nome || '';
      const detalhar = async () => {
        try {
          const { tarefa } = await post(`sequencias/${s.id}/detalhar`);
          parar?.();
          parar = null;
          seguir(tarefa.id, tarefa);
          desenhar();
        } catch (erro) {
          aviso(erro.message, 'erro');
        }
      };
      substituir(alvo,
        el('a', { href: '#/bimestre', classe: 'voltar', texto: '← Planejamentos' }),
        el('div', { classe: 'titulo-tela' }, [
          el('h1', { texto: s.titulo || 'Planejando o bimestre…' }),
          botao('Excluir', ocupado('Excluindo…', async () => {
            if (!(await confirmar('Excluir esta sequência? As aulas já criadas continuam na sua biblioteca.', 'Excluir'))) return;
            await del(`sequencias/${s.id}`).then(() => ctx.navegar('#/bimestre'), (erro) => aviso(erro.message, 'erro'));
          }), 'botao botao-perigo'),
        ]),
        el('p', { classe: 'meta', texto: `${rotuloAula(s)}${s.bimestre ? ` · ${s.bimestre}º bimestre` : ''} · Conteúdos: ${s.conteudos}` }),
        s.detalhes?.origem_anual ? el('p', {}, el('a', { href: `#/sequencia/${s.detalhes.origem_anual}`, texto: 'Ver o planejamento anual de onde este bimestre saiu' })) : null,
        ativa ? el('p', { classe: 'vazio', texto: etapaAtual?.id === 'planejamento' ? 'Escrevendo o planejamento detalhado (BNCC, objetivos e conteúdos)…' : 'Montando a sequência de aulas…' }) : null,
        ativa?.etapas?.length ? andamentoDaTarefa(ativa) : null,
        !ativa && s.itens.length ? el('div', { classe: 'acoes acoes-esquerda' }, [
          p ? botao('Baixar .docx', () => abrirDownloadDocx(s, turmaNome, () => desenhar()), 'botao botao-primario') : null,
          p
            ? botao('Refazer o planejamento detalhado', ocupado('Iniciando…', detalhar), 'botao')
            : botao('Gerar planejamento detalhado', ocupado('Iniciando…', detalhar), 'botao botao-primario'),
        ]) : null,
        p ? secaoPlanejamento(p) : null,
        s.itens.length ? el('h2', { texto: 'Sequência de aulas' }) : null,
        !ativa && !s.itens.length ? el('p', { classe: 'erro', texto: 'Não foi possível montar a sequência. Exclua e tente de novo.' }) : null,
        el('ol', { classe: 'sequencia' }, s.itens.map((i) => el('li', { classe: 'cartao' }, [
          el('div', {}, [el('strong', { texto: `Aula ${i.ordem}: ${i.assunto}` }), el('p', { texto: i.objetivo }), i.observacoes ? el('p', { classe: 'meta', texto: i.observacoes }) : null]),
          i.aula_id
            ? el('a', { classe: 'botao', href: `#/aula/${i.aula_id}`, texto: 'Abrir aula' })
            : botao('Gerar esta aula', () => ctx.novaAulaDe({
              etapa: s.etapa || etapaDaSerie(s.serie), serie: String(s.serie), materia: s.materia || MATERIA_PADRAO, assunto: i.assunto, turma_id: s.turma_id, bimestre: s.bimestre ? String(s.bimestre) : '',
              observacoes: `Aula ${i.ordem} de ${s.itens.length} da sequência "${s.titulo}". Objetivo: ${i.objetivo}. ${i.observacoes || ''}`.trim(),
              sequencia_id: s.id, ordem: i.ordem,
            }), 'botao botao-primario'),
        ]))),
      );
      if (ativa && !parar) seguir(ativa.id, ativa);
      renderizarMatematica(alvo);
    } catch (erro) {
      mostrarErro(alvo, erro, desenhar);
    }
  }
  /** Planejamento anual: os 4 bimestres e, em cada um, o botão para detalhar o bimestre (sequência de aulas). */
  async function desenharAnual(s, ativa) {
    const p = s.detalhes?.planejamento_anual;
    let turmaNome = '';
    if (s.turma_id) turmaNome = (await get('turmas').catch(() => ({ turmas: [] }))).turmas.find((t) => t.id === s.turma_id)?.nome || '';
    const criados = s.detalhes?.bimestres_criados || {};
    const refazer = async () => {
      if (p && !(await confirmar('Refazer o planejamento anual? O atual será substituído (os bimestres já detalhados continuam salvos).', 'Refazer'))) return;
      try {
        const { tarefa } = await post(`sequencias/${s.id}/detalhar`);
        parar?.();
        parar = null;
        seguir(tarefa.id, tarefa);
        desenhar();
      } catch (erro) {
        aviso(erro.message, 'erro');
      }
    };
    const detalharBimestre = async (n) => {
      try {
        const r = await post(`sequencias/${s.id}/bimestre`, { bimestre: n });
        ctx.navegar(`#/sequencia/${r.sequencia.id}`);
      } catch (erro) {
        aviso(erro.message, 'erro');
      }
    };
    const bloco = (titulo, conteudo) => el('div', { classe: 'cartao bloco-planejamento' }, [el('h3', { texto: titulo }), ...conteudo]);
    const lista = (itens, classe = '') => el('ul', { classe }, itens.map((t) => el('li', { texto: t })));
    substituir(alvo,
      el('a', { href: '#/bimestre', classe: 'voltar', texto: '← Planejamentos' }),
      el('div', { classe: 'titulo-tela' }, [
        el('h1', { texto: s.titulo || 'Planejando o ano letivo…' }),
        botao('Excluir', ocupado('Excluindo…', async () => {
          if (!(await confirmar('Excluir este planejamento anual? Os bimestres já detalhados continuam salvos.', 'Excluir'))) return;
          await del(`sequencias/${s.id}`).then(() => ctx.navegar('#/bimestre'), (erro) => aviso(erro.message, 'erro'));
        }), 'botao botao-perigo'),
      ]),
      el('p', { classe: 'meta', texto: `${rotuloAula(s)} · ano letivo · Conteúdos: ${s.conteudos}` }),
      ativa ? el('p', { classe: 'vazio', texto: 'Distribuindo os conteúdos pelos 4 bimestres, com habilidades da BNCC…' }) : null,
      ativa?.etapas?.length ? andamentoDaTarefa(ativa) : null,
      !ativa && !p ? el('p', { classe: 'erro', texto: 'O planejamento anual não ficou pronto.' }) : null,
      !ativa ? el('div', { classe: 'acoes acoes-esquerda' }, [
        p ? botao('Baixar .docx', () => abrirDownloadDocx(s, turmaNome, () => desenhar()), 'botao botao-primario') : null,
        botao(p ? 'Refazer o planejamento anual' : 'Tentar novamente', ocupado('Iniciando…', refazer), p ? 'botao' : 'botao botao-primario'),
      ]) : null,
      p ? el('section', { classe: 'planejamento', 'aria-label': 'Planejamento anual' }, [
        p.ementa ? el('p', { classe: 'ementa' }, [el('strong', { texto: 'Ementa: ' }), p.ementa]) : null,
        p.cobertura ? el('p', { classe: 'dica', texto: `Habilidades da BNCC da série previstas no ano: ${p.cobertura.usadas} de ${p.cobertura.total} (só códigos da lista oficial; nenhum repetido entre bimestres).` }) : null,
        ...p.bimestres.map((b) => el('div', { classe: 'cartao bimestre-anual' }, [
          el('div', { classe: 'titulo-tela' }, [
            el('h2', { texto: `${b.bimestre}º bimestre` }),
            criados[b.bimestre]
              ? el('a', { classe: 'botao', href: `#/sequencia/${criados[b.bimestre]}`, texto: 'Abrir o bimestre' })
              : botao('Detalhar este bimestre', ocupado('Criando…', () => detalharBimestre(b.bimestre)), 'botao botao-primario'),
          ]),
          el('div', { classe: 'grade-planejamento' }, [
            bloco('Habilidades (BNCC)', b.habilidades.length
              ? b.habilidades.map((h) => el('p', { classe: 'habilidade' }, [el('strong', { texto: `${h.codigo} ` }), h.descricao]))
              : [vazio('Nenhuma habilidade da lista oficial neste bimestre.')]),
            bloco('Objetivos de aprendizagem', [lista(b.objetivos, 'lista-check')]),
            bloco('Conteúdos', b.conteudos.flatMap((c) => [el('p', { classe: 'tema', texto: c.tema }), lista(c.topicos, 'lista-check')])),
          ]),
        ])),
        el('div', { classe: 'grade-planejamento grade-planejamento-2' }, [
          bloco('Competências', [
            el('p', { classe: 'meta', texto: 'Gerais' }),
            lista(p.competencias_gerais.map((n) => `${n}. ${COMPETENCIAS_GERAIS[n]}`), 'lista-simples'),
            ...(() => {
              const esp = competenciasEspecificas(p);
              return esp.itens.length ? [el('p', { classe: 'meta', texto: `Específicas de ${esp.area}` }), lista(esp.itens.map(([n, txt]) => `${n}. ${txt}`), 'lista-simples')] : [];
            })(),
          ]),
          bloco('Avaliação', [lista(p.avaliacao, 'lista-check'), p.recuperacao ? el('p', { texto: `Recuperação: ${p.recuperacao}` }) : null]),
        ]),
      ]) : null,
    );
    renderizarMatematica(alvo);
  }

  await desenhar();
  return () => parar?.();
}

// ---------------------------------------------------------------------------
// Banco de questões
// ---------------------------------------------------------------------------
export async function telaBanco(alvo) {
  const serie = seletorSerie('', { vazio: ['', 'Todas as séries'] });
  const materia = seletorMateria(null, '', { vazio: ['', 'Todas as matérias'] });
  const tipo = seletor([['', 'Todos os tipos'], ['multipla', 'Múltipla escolha'], ['discursiva', 'Discursiva']], '');
  const dificuldade = seletor([['', 'Todas'], ['fácil', 'Fácil'], ['médio', 'Médio'], ['difícil', 'Difícil']], '');
  const habilidade = el('input', { type: 'search', maxlength: 20, placeholder: 'Ex.: EF07HI06', autocapitalize: 'characters' });
  const busca = el('input', { type: 'search', placeholder: 'Buscar no enunciado ou assunto' });
  const lista = el('div', { classe: 'lista-questoes' });
  const requisicoes = criarContadorDeRequisicoes();
  async function carregar() {
    const id = requisicoes.proxima();
    listaCarregando(lista, 'questoes', 4, 'Carregando as questões…');
    const q = new URLSearchParams();
    if (serie.value) q.set('serie', serie.value);
    if (materia.value) q.set('materia', materia.value);
    if (tipo.value) q.set('tipo', tipo.value);
    if (dificuldade.value) q.set('nivel', dificuldade.value);
    if (normalizarCodigoBncc(habilidade.value)) q.set('habilidade', normalizarCodigoBncc(habilidade.value));
    if (busca.value.trim()) q.set('busca', busca.value.trim());
    try {
      const { questoes } = await get(`questoes?${q}`);
      if (!requisicoes.vigente(id)) return;
      if (!questoes.length) return listaPronta(lista, vazio('Nenhuma questão. As questões das avaliações que você gera entram aqui automaticamente.'));
      listaPronta(lista, el('p', { classe: 'meta', texto: contagem(questoes.length, 'questão', 'questões') }), ...questoes.map((x) => el('div', { classe: 'cartao questao-banco' }, [
        el('p', { classe: 'meta', texto: `${rotuloAula(x)} · ${x.assunto} · ${x.tipo === 'multipla' ? 'múltipla escolha' : 'discursiva'}${x.nivel ? ` · ${x.nivel}` : ''}${x.habilidades?.length ? ` · ${x.habilidades.join(', ')}` : ''}` }),
        el('p', { texto: x.enunciado }),
        x.alternativas?.length ? el('ol', { classe: 'alternativas', type: 'A' }, x.alternativas.map((a) => el('li', { texto: a }))) : null,
        el('p', { classe: 'resposta', texto: `Resposta: ${x.resposta}` }),
        el('div', { classe: 'acoes acoes-esquerda' }, [
          x.aula_id ? el('a', { classe: 'botao botao-pequeno', href: `#/aula/${x.aula_id}`, texto: 'Ver aula de origem' }) : null,
          botao('Excluir', ocupado('Excluindo…', async () => {
            if (!(await confirmar('Excluir esta questão do banco?', 'Excluir'))) return;
            await del(`questoes/${x.id}`).then(carregar, (erro) => aviso(erro.message, 'erro'));
          }), 'botao botao-pequeno botao-perigo'),
        ]),
      ])));
      renderizarMatematica(lista);
    } catch (erro) {
      if (requisicoes.vigente(id)) mostrarErro(lista, erro, carregar);
    }
  }
  let espera;
  for (const c of [busca, habilidade]) c.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(carregar, 300); });
  for (const c of [serie, materia, tipo, dificuldade]) c.addEventListener('change', carregar);
  const filtros = maisOpcoes('Mais filtros', [campo('Tipo', tipo), campo('Dificuldade', dificuldade), campo('Habilidade BNCC', habilidade)], () => {
    const n = [tipo, dificuldade, habilidade].filter((c) => c.value.trim()).length;
    return n ? contagem(n, 'filtro ligado', 'filtros ligados') : 'tipo, dificuldade e habilidade da BNCC';
  });
  substituir(alvo,
    el('h1', { texto: 'Banco de questões' }),
    el('p', { classe: 'dica', texto: 'Para montar uma prova com estas questões, abra a aula e use "Do banco de questões" na aba Avaliação.' }),
    el('div', { classe: 'filtros' }, [campo('Série', serie), campo('Matéria', materia), campo('Buscar', busca), filtros.elemento]),
    lista
  );
  carregar();
}

// ---------------------------------------------------------------------------
// Comunidade
// ---------------------------------------------------------------------------
export async function telaComunidade(alvo, ctx) {
  const serie = seletorSerie('', { vazio: ['', 'Todas as séries'] });
  const materia = seletorMateria(null, '', { vazio: ['', 'Todas as matérias'] });
  const busca = el('input', { type: 'search', placeholder: 'Buscar por assunto' });
  const lista = el('div', { classe: 'grade-cartoes' });
  const requisicoes = criarContadorDeRequisicoes();
  async function carregar() {
    const id = requisicoes.proxima();
    listaCarregando(lista, 'cartoes', 6, 'Carregando as aulas da comunidade…');
    const q = new URLSearchParams();
    if (serie.value) q.set('serie', serie.value);
    if (materia.value) q.set('materia', materia.value);
    if (busca.value.trim()) q.set('busca', busca.value.trim());
    try {
      const { aulas } = await get(`comunidade?${q}`);
      if (!requisicoes.vigente(id)) return;
      if (!aulas.length) return listaPronta(lista, vazio('Nenhuma aula compartilhada ainda. Compartilhe as suas na aba "Aula interativa" de cada aula.'));
      listaPronta(lista, ...aulas.map((a) => {
        // o coração muda na hora; se o servidor falhar, volta e avisa
        const deOutros = a.curtidas - (a.curtida ? 1 : 0);
        const curtir = botao('', () => curtida.definir(!curtida.atual()), 'botao botao-pequeno');
        const mostrarCurtida = (sim) => {
          const n = deOutros + (sim ? 1 : 0);
          curtir.textContent = `${sim ? '❤️' : '🤍'} ${n}`;
          rotular(curtir, `Curtir esta aula (${contagem(n, 'curtida')})`, sim);
        };
        const curtida = criarOtimista({
          inicial: Boolean(a.curtida), mostrar: mostrarCurtida,
          enviar: async () => (await post(`comunidade/${a.id}/curtir`)).curtida,
          aoFalhar: avisarDesfeito('A curtida não foi salva.'),
        });
        mostrarCurtida(curtida.atual());
        return el('div', { classe: 'cartao cartao-aula' }, [
          el('div', { classe: 'cartao-aula-topo' }, [el('span', { classe: 'meta', texto: rotuloAula(a) }), el('span', { classe: `selo-nivel nivel-${a.nivel}`, texto: rotuloNivel(a.nivel) })]),
          el('h2', { texto: a.titulo || a.assunto }),
          el('p', { classe: 'meta', texto: a.assunto }),
          chips(a.tem, a.materia),
          el('div', { classe: 'acoes acoes-esquerda' }, [
            curtir,
            a.publica && a.slug ? el('a', { classe: 'botao botao-pequeno', href: `/a/${a.slug}`, target: '_blank', rel: 'noopener', texto: 'Ver aula interativa' }) : null,
            a.minha ? el('a', { classe: 'botao botao-pequeno', href: `#/aula/${a.id}`, texto: 'É sua: abrir' }) : botao('Usar esta aula', ocupado('Copiando…', async () => {
              try {
                const { aula } = await post(`comunidade/${a.id}/usar`);
                aviso('Aula copiada para a sua biblioteca.');
                ctx.navegar(`#/aula/${aula.id}`);
              } catch (erro) {
                aviso(erro.message, 'erro');
              }
            }), 'botao botao-pequeno botao-primario'),
          ]),
        ]);
      }));
    } catch (erro) {
      if (requisicoes.vigente(id)) mostrarErro(lista, erro, carregar);
    }
  }
  let espera;
  busca.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(carregar, 300); });
  serie.addEventListener('change', carregar);
  materia.addEventListener('change', carregar);
  substituir(alvo,
    el('h1', { texto: 'Comunidade' }),
    el('p', { classe: 'dica', texto: 'Aulas que outros professores compartilharam. Use uma aula para copiá-la para a sua biblioteca e adaptar.' }),
    el('div', { classe: 'filtros' }, [campo('Série', serie), campo('Matéria', materia), campo('Buscar', busca)]),
    lista
  );
  carregar();
}
