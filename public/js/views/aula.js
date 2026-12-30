// Tela de uma aula: plano, slides, avaliação, gabarito, aula interativa e resultados.
// A geração roda no servidor em segundo plano; aqui só acompanhamos o progresso.

import { get, post, patch, del } from '../api.js?v=__VERSAO__';
import { acompanharTarefa } from '../sessao.js?v=__VERSAO__';
import {
  el, $, substituir, botao, rotular, ocupado, aviso, janela, confirmar, perguntar, campo, seletor, NIVEIS, rotuloNivel,
  renderizarMatematica, esqueleto, andamentoDaTarefa, esperaComPrazo, mostrarErro, avisarDesfeito, conferirNaHora, conferirCampos, rotuloAula, anexar,
} from '../ui.js?v=__VERSAO__';
import { parteDisponivel, nomeMateria, rotuloSerie, etapaDaSerie, MATERIA_PADRAO, materiaPorId, etapaPorId } from '../../core/catalogo.js?v=__VERSAO__';
import { criarOtimista } from '../../core/assincrono.js?v=__VERSAO__';
import { formatarDataDigitada, normalizarData, regraTexto } from '../../core/campos.js?v=__VERSAO__';
import { contagem, plural } from '../../core/texto.js?v=__VERSAO__';
import { nomeDeArquivoSeguro, guardarSlides } from '../../core/arquivos.js?v=__VERSAO__';
import { validarEdicaoDeQuestao } from '../../core/validadores.js?v=__VERSAO__';
import { resumoDaCorrecao, corrigirLote, textoDaCaixaDeCorrecao, perdasAoMudarGabarito, CORTE_REFORCO } from '../../core/correcao.js?v=__VERSAO__';
import { notasRevisadas } from '../../core/discursivas.js?v=__VERSAO__';
import { blocoCartao, blocoDiscursivas } from './aula-correcao.js?v=__VERSAO__';
import { montarDoBanco } from './aula-banco.js?v=__VERSAO__';
import { escolherImagem } from './aula-imagens.js?v=__VERSAO__';
import { montarSlide } from '../../slides-render.js?v=__VERSAO__';
import { exportarPptx } from '../../pptx.js?v=__VERSAO__';
import { secoesDaMateria } from '../../core/estrutura.js?v=__VERSAO__';
import { dadosDaPagina } from '../../core/interativa.js?v=__VERSAO__';
import { montarPaginaInterativa } from '../../interativa/montar.js?v=__VERSAO__';

// [aba, rótulo, parte da aula que ela mostra]
const ABAS = [
  ['plano', 'Plano de aula', 'plano'],
  ['slides', 'Slides', 'slides'],
  ['avaliacao', 'Avaliação', 'prova'],
  ['gabarito', 'Gabarito', 'prova'],
  ['correcao', 'Correção e habilidades', 'prova'],
  ['interativa', 'Aula interativa', 'interativa'],
  ['resultados', 'Resultados dos alunos', 'interativa'],
];
export const AVISO_IA = 'Conteúdo gerado por IA: revise antes de usar em sala.';
const QR_JS = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';

// Cabeçalho dos documentos impressos (escola, professor, turma, data): fica só neste navegador.
const CHAVE_CABECALHO = 'proff:cabecalho';
const lerCabecalho = () => { try { return JSON.parse(localStorage.getItem(CHAVE_CABECALHO)) || {}; } catch { return {}; } };
const hojeEmManaus = () => new Date(Date.now() - 4 * 3600 * 1000).toISOString().slice(0, 10).split('-').reverse().join('/');

export async function telaAula(alvo, aulaId, ctx) {
  const t = { aula: null, tarefas: [], avaliacoes: [], aba: ctx.aba || 'plano', paradas: [], turmas: [], html: null, versao: 'original' };
  substituir(alvo, esqueleto('aula', 1, 'Abrindo a aula…'));

  async function recarregar() {
    const r = await get(`aulas/${aulaId}`);
    Object.assign(t, { aula: r.aula, tarefas: r.tarefas, avaliacoes: r.avaliacoes, html: null });
  }

  try {
    const [, { turmas }] = await Promise.all([recarregar(), get('turmas')]);
    t.turmas = turmas;
  } catch (erro) {
    return mostrarErro(alvo, erro, ctx.recarregar);
  }

  const estado = () => t.aula.estado || {};
  const materia = () => t.aula.materia || MATERIA_PADRAO;
  const etapa = () => t.aula.etapa || etapaDaSerie(t.aula.serie);
  const entrada = () => ({ etapa: etapa(), serie: String(t.aula.serie), materia: materia(), assunto: t.aula.assunto });
  const disponivel = (aba) => parteDisponivel(materia(), ABAS.find(([id]) => id === aba)?.[2]);
  const ativa = (tipo) => t.tarefas.find((x) => x.tipo === tipo && ['pendente', 'rodando'].includes(x.status));

  // o que as telas auxiliares (correção, banco, imagens) usam desta tela
  const contexto = {
    t, estado, materia, aula: () => t.aula, redesenhar: () => desenharAba(),
    perdasDoGabarito: () => perdasDoGabarito(), confirmarPerdas: (...a) => confirmarPerdas(...a),
  };

  // ---------- estrutura da tela ----------
  const progresso = el('div', { classe: 'progresso-aula' });
  // o leitor de tela ouve só a mudança de etapa (a caixa de progresso é redesenhada inteira)
  const anuncio = el('p', { classe: 'so-leitor', role: 'status' });
  const conteudo = el('div', { classe: 'painel cartao' });
  const abas = el('nav', { classe: 'abas', role: 'tablist', 'aria-label': 'Partes da aula' });
  // no celular, as 7 abas viram uma lista de escolha (não cabem na largura)
  const abasCelular = el('div', { classe: 'abas-celular' });

  function desenharTudo() {
    const a = t.aula;
    substituir(alvo,
      el('div', { classe: 'cartao cabecalho-aula' }, [
        el('div', {}, [
          el('a', { href: '#/aulas', classe: 'voltar', texto: '← Minhas aulas' }),
          el('h1', { texto: a.titulo || a.assunto }),
          el('p', { classe: 'meta' }, [
            document.createTextNode(`${rotuloAula(a)} · ${a.assunto} · `),
            el('span', { classe: `selo-nivel nivel-${a.nivel}`, texto: rotuloNivel(a.nivel) }),
            a.origem_id ? el('span', { classe: 'meta', texto: ' · versão de outra aula' }) : null,
          ]),
        ]),
        el('div', { classe: 'controles-aula' }, [
          campo('Turma', seletorTurma()),
          campo('Bimestre', seletorBimestre()),
          el('div', { classe: 'acoes' }, [botao('Criar versão…', criarVersao)]),
          // ação destrutiva longe das outras, menor e sempre com confirmação
          el('div', { classe: 'zona-perigo' }, botao('Excluir aula', ocupado('Excluindo…', excluir), 'botao botao-pequeno botao-perigo')),
        ]),
      ]),
      el('p', { classe: 'aviso aviso-ia', role: 'note', texto: AVISO_IA }),
      progresso,
      anuncio,
      abas,
      abasCelular,
      conteudo
    );
    desenharAbas();
    desenharProgresso();
    desenharAba();
  }

  function seletorTurma() {
    const s = seletor([['', 'Sem turma'], ...t.turmas.map((x) => [x.id, x.nome])], t.aula.turma_id);
    return salvarNaHora(s, 'turma_id', 'A turma não foi salva.');
  }
  function seletorBimestre() {
    const s = seletor([['', '—'], ['1', '1º'], ['2', '2º'], ['3', '3º'], ['4', '4º']], t.aula.bimestre);
    return salvarNaHora(s, 'bimestre', 'O bimestre não foi salvo.');
  }
  /** A escolha vale na hora; se o servidor recusar, o seletor volta ao valor salvo. */
  function salvarNaHora(s, nome, falhou) {
    const escolha = criarOtimista({
      inicial: s.value,
      mostrar: (v) => { s.value = v; },
      enviar: async (v) => {
        const { aula } = await patch(`aulas/${t.aula.id}`, { [nome]: v || null });
        t.aula[nome] = aula[nome]; // só este campo: o outro seletor pode estar salvando ao mesmo tempo
        return v;
      },
      aoConfirmar: () => aviso('Salvo.'),
      aoFalhar: avisarDesfeito(falhou),
    });
    s.addEventListener('change', () => escolha.definir(s.value));
    return s;
  }

  function desenharAbas() {
    substituir(abas, ...ABAS.map(([id, rotulo]) => {
      const pronta = disponivel(id);
      const b = botao(pronta ? rotulo : `${rotulo} (em breve)`, () => { t.aba = id; desenharAbas(); desenharAba(); }, `aba ${t.aba === id ? 'ativa' : ''} ${pronta ? '' : 'aba-em-preparo'}`);
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(t.aba === id));
      return b;
    }));
    const escolha = seletor(ABAS.map(([id, rotulo]) => [id, disponivel(id) ? rotulo : `${rotulo} (em breve)`]), t.aba);
    escolha.addEventListener('change', () => { t.aba = escolha.value; desenharAbas(); desenharAba(); });
    substituir(abasCelular, campo('Parte da aula', escolha));
  }

  // ---------- progresso das tarefas ----------
  function desenharProgresso() {
    const ativas = t.tarefas.filter((x) => ['pendente', 'rodando'].includes(x.status) || x._recente);
    if (!ativas.length) return substituir(progresso);
    const etapaAtual = ativas.flatMap((x) => x.etapas).find((e) => e.situacao === 'gerando')?.rotulo;
    if (etapaAtual && anuncio.textContent !== `Gerando: ${etapaAtual}`) anuncio.textContent = `Gerando: ${etapaAtual}`;
    substituir(progresso, ...ativas.map((tarefa) => {
      const rodando = ['pendente', 'rodando'].includes(tarefa.status);
      return el('div', { classe: 'cartao' }, [
      el('strong', { texto: { plano: 'Gerando o plano de aula', slides: 'Gerando os slides', prova: 'Gerando a avaliação', interativa: 'Gerando a aula interativa' }[tarefa.tipo] }),
      // progresso real (etapas concluídas) e tempo estimado pela média das etapas já feitas
      rodando && tarefa.etapas.length ? andamentoDaTarefa(tarefa) : null,
      el('p', { classe: 'dica', texto: 'Pode fechar ou sair desta tela: a geração continua no servidor.' }),
      el('ol', { classe: 'progresso' }, tarefa.etapas.map((e) => el('li', { 'data-situacao': e.situacao }, [
        document.createTextNode(e.rotulo),
        e.detalhe || e.situacao === 'gerando' ? el('span', { classe: 'detalhe', texto: ` — ${e.situacao === 'gerando' ? 'gerando…' : e.detalhe}` }) : null,
      ]))),
      tarefa.status === 'erro' ? el('p', { classe: 'erro', texto: tarefa.erro || 'Algumas etapas falharam.' }) : null,
      // as partes prontas ficam; tentar de novo gera só o que falhou (com outro provedor de IA, se o primeiro estiver fora)
      tarefa.status === 'erro' && !ativa(tarefa.tipo) ? botao('Tentar novamente', ocupado('Iniciando…', () => { tarefa._recente = false; return gerar(tarefa.tipo); }), 'botao botao-primario') : null,
    ]);
    }));
  }
  /** Espera de um pedido só (refazer slide, trocar questão): aviso com prazo dentro do próprio item. Devolve quem o tira. */
  function esperarEm(item, texto) {
    const espera = esperaComPrazo(texto, 20);
    item?.setAttribute('aria-busy', 'true');
    item?.append(espera);
    return () => { espera.remove(); item?.removeAttribute('aria-busy'); };
  }

  function acompanhar(tarefa) {
    t.tarefas = [...t.tarefas.filter((x) => x.id !== tarefa.id), tarefa];
    desenharProgresso();
    const parar = acompanharTarefa(tarefa.id, async (atualizada) => {
      t.tarefas = t.tarefas.map((x) => (x.id === atualizada.id ? atualizada : x));
      desenharProgresso();
      if (['pronta', 'erro'].includes(atualizada.status)) {
        atualizada._recente = atualizada.status === 'erro';
        await recarregar().catch(() => {});
        window.dispatchEvent(new Event('proff:uso')); // atualiza os pedidos à IA que restam hoje
        t.tarefas = t.tarefas.map((x) => (x.id === atualizada.id ? atualizada : x));
        desenharTudo();
        aviso(atualizada.status === 'pronta' ? 'Pronto!' : 'Algumas partes falharam. Você pode tentar de novo.', atualizada.status === 'pronta' ? 'ok' : 'erro');
      }
    });
    t.paradas.push(parar);
  }

  async function gerar(tipo, novo = false) {
    if (novo && !(await confirmar('Gerar de novo substitui o conteúdo atual desta parte. Continuar?', 'Gerar de novo'))) return;
    try {
      const { tarefa } = await post(`aulas/${t.aula.id}/gerar`, { tipo, novo });
      acompanhar(tarefa);
    } catch (erro) {
      aviso(erro.message, 'erro');
    }
  }

  // ---------- conteúdo de cada aba ----------
  function desenharAba() {
    const desenhar = { plano: abaPlano, slides: abaSlides, avaliacao: abaAvaliacao, gabarito: abaGabarito, correcao: abaCorrecao, interativa: abaInterativa, resultados: abaResultados }[t.aba];
    substituir(conteudo);
    if (!disponivel(t.aba)) {
      const rotulo = ABAS.find(([id]) => id === t.aba)[1];
      conteudo.append(el('div', { classe: 'em-preparo' }, [
        el('h2', { texto: `${rotulo}: em preparação` }),
        el('p', { texto: `Em ${nomeMateria(materia(), etapa())}, esta parte chega nas próximas versões do Proff, com um validador próprio da matéria. Por enquanto, o plano de aula já está completo e pode ser impresso ou salvo em PDF.` }),
        botao('Ver o plano de aula', () => { t.aba = 'plano'; desenharAbas(); desenharAba(); }, 'botao botao-primario'),
      ]));
      return;
    }
    desenhar();
    renderizarMatematica(conteudo);
  }

  const vazio = (texto) => el('p', { classe: 'vazio', texto });
  const lista = (itens, ordenada = false) => (itens?.length ? el(ordenada ? 'ol' : 'ul', {}, itens.map((x) => el('li', { texto: x }))) : null);
  const secaoDoc = (titulo, corpo) => (corpo ? [el('h3', { texto: titulo }), corpo] : []);
  const paragrafo = (x) => (x ? el('p', { texto: x }) : null);
  const cabecalhoDoc = (titulo) => {
    const c = lerCabecalho();
    const turma = c.turma || t.turmas.find((x) => x.id === t.aula.turma_id)?.nome || '';
    const partes = [c.escola && `Escola: ${c.escola}`, c.professor && `Professor(a): ${c.professor}`, turma && `Turma: ${turma}`, `Data: ${c.data || hojeEmManaus()}`].filter(Boolean);
    return [
      el('p', { classe: 'cabecalho-impressao', texto: partes.join(' · ') }),
      el('h2', { texto: titulo }),
      el('p', { classe: 'meta', texto: `${rotuloAula(t.aula)} · ${t.aula.assunto}` }),
    ];
  };

  function editarCabecalho() {
    const c = lerCabecalho();
    const entrada = (valor, max) => el('input', { type: 'text', value: valor || '', maxlength: String(max) });
    const escola = entrada(c.escola, 120);
    const professor = entrada(c.professor, 80);
    const turma = entrada(c.turma, 40);
    const data = entrada(c.data, 20);
    // aceita 30122026, 30-12-26 ou 2026-12-30; texto livre ("___/___") continua valendo
    data.addEventListener('input', (e) => {
      if (!e.inputType?.startsWith('delete') && data.selectionStart === data.value.length) data.value = formatarDataDigitada(data.value);
    });
    data.addEventListener('blur', () => { data.value = normalizarData(data.value); });
    const j = janela('Cabeçalho para impressão', [
      el('p', { classe: 'dica', texto: 'Aparece no plano, na avaliação e no gabarito impressos. Fica salvo só neste navegador.' }),
      campo('Escola', escola),
      campo('Professor(a)', professor),
      campo('Turma', turma, 'Em branco: usa a turma da aula.'),
      campo('Data', data, `Em branco: a data de hoje (${hojeEmManaus()}).`),
    ], {
      acoes: [botao('Cancelar', () => j.fechar()), botao('Salvar', () => {
        localStorage.setItem(CHAVE_CABECALHO, JSON.stringify({ escola: escola.value.trim(), professor: professor.value.trim(), turma: turma.value.trim(), data: normalizarData(data.value) }));
        j.fechar();
        desenharAba();
      }, 'botao botao-primario')],
    });
  }
  const botaoCabecalho = () => botao('Cabeçalho', editarCabecalho);

  function barraAcoes(...itens) {
    return el('div', { classe: 'acoes' }, itens.filter(Boolean));
  }

  function avaliar(parte) {
    const salva = t.avaliacoes.find((a) => a.parte === parte);
    const botoes = [[1, '👍', 'Gostei deste conteúdo'], [-1, '👎', 'Não gostei deste conteúdo']].map(([nota, icone, nome]) => ({ nota, nome, b: botao(icone, () => dar(nota), 'botao-icone') }));
    const mostrar = (a) => botoes.forEach(({ nota, nome, b }) => {
      b.classList.toggle('marcado', a?.nota === nota);
      rotular(b, nome, a?.nota === nota);
    });
    // marca na hora, sem redesenhar a aba; o "obrigado" só sai quando o servidor confirma
    const escolha = criarOtimista({
      inicial: salva, mostrar,
      enviar: async (a) => {
        const { avaliacao } = await post(`aulas/${t.aula.id}/avaliar`, { parte, nota: a.nota, comentario: a.comentario });
        t.avaliacoes = [...t.avaliacoes.filter((x) => x.parte !== parte), avaliacao];
        return a;
      },
      aoConfirmar: () => aviso('Obrigado pela avaliação!'),
      aoFalhar: avisarDesfeito('A avaliação não foi salva.'),
    });
    const dar = async (nota) => {
      const comentario = nota === -1 ? await perguntar('O que não ficou bom?', 'Conte rapidamente (opcional). Isso ajuda a melhorar as próximas aulas.', { textoOk: 'Enviar' }) : '';
      if (comentario !== null) escolha.definir({ nota, comentario });
    };
    mostrar(salva);
    return el('div', { classe: 'avaliacao-conteudo' }, [
      el('span', { texto: 'Este conteúdo ficou bom?' }),
      ...botoes.map((x) => x.b),
      el('small', { classe: 'dica', texto: 'Planos bem avaliados viram exemplo para as próximas aulas.' }),
    ]);
  }

  // ---------- plano ----------
  function abaPlano() {
    const p = estado().plano;
    if (!p) {
      conteudo.append(ativa('plano') ? vazio('O plano está sendo gerado…') : el('div', {}, [vazio('O plano ainda não foi gerado.'), botao('Gerar plano de aula', ocupado('Iniciando…', () => gerar('plano')), 'botao botao-primario')]));
      return;
    }
    const habilidades = p.habilidades_bncc?.length
      ? el('ul', {}, p.habilidades_bncc.map((h) => el('li', {}, [el('strong', { texto: h.codigo }), document.createTextNode(` ${h.descricao}`)])))
      : null;
    // fontes sugeridas na visão geral (História, Geografia, Filosofia, Sociologia)
    const fontes = (estado().visao?.fontes || []).filter((f) => f?.descricao);
    const listaFontes = fontes.length
      ? el('ul', {}, fontes.map((f) => el('li', {}, [document.createTextNode(f.descricao), f.referencia ? el('em', { texto: ` (${f.referencia})` }) : null])))
      : null;
    const conferir = JSON.stringify(p).includes('[CONFERIR]');
    const etapas = p.etapas?.length
      ? el('table', { classe: 'tabela' }, [
          el('thead', {}, el('tr', {}, ['Etapa', 'Tempo', 'Como fazer'].map((x) => el('th', { texto: x })))),
          el('tbody', {}, p.etapas.map((e) => el('tr', {}, [el('td', { texto: e.nome }), el('td', { texto: e.duracao }), el('td', { texto: e.descricao })]))),
        ])
      : null;
    anexar(conteudo,
      barraAcoes(
        botao('✏️ Editar plano', ocupado('Abrindo…', editarPlano)),
        botao('Imprimir / PDF', () => imprimir('plano')),
        botaoCabecalho(),
        ativa('plano') ? null : botao('Gerar outro plano', ocupado('Iniciando…', () => gerar('plano', true))),
      ),
      ...(p.avisos || []).map((a) => el('p', { classe: 'aviso aviso-atencao', texto: `Atenção: ${a}` })),
      conferir ? el('p', { classe: 'aviso aviso-atencao', texto: 'Há trechos marcados com [CONFERIR]: a IA não teve certeza da informação. Confira antes de usar.' }) : null,
      el('div', { classe: 'documento', 'data-imprimir': 'plano' }, [
        ...cabecalhoDoc(p.titulo),
        el('p', { classe: 'meta', texto: `Duração: ${p.duracao || '—'} · Nível: ${rotuloNivel(t.aula.nivel)}` }),
        ...secaoDoc('Habilidades da BNCC', habilidades),
        habilidades ? el('p', { classe: 'dica' }, [document.createTextNode('Códigos conferidos com a lista da BNCC. Texto oficial: '), el('a', { href: 'http://basenacionalcomum.mec.gov.br/', target: '_blank', rel: 'noopener', texto: 'basenacionalcomum.mec.gov.br' })]) : null,
        ...secaoDoc('Objetivos', lista(p.objetivos)),
        ...secaoDoc('Conhecimentos prévios', lista(p.conhecimentos_previos)),
        ...secaoDoc('Recursos', lista(p.recursos)),
        ...secaoDoc('Desenvolvimento', etapas),
        ...secaoDoc('Fontes sugeridas', listaFontes),
        listaFontes ? el('p', { classe: 'dica', texto: 'Confira cada fonte (autor, título e data) antes de usar com a turma.' }) : null,
        ...secaoDoc('Avaliação', paragrafo(p.avaliacao)),
        ...secaoDoc('Tarefa de casa', paragrafo(p.tarefa_casa)),
        ...secaoDoc('Adaptações', paragrafo(p.adaptacoes)),
      ]),
      avaliar('plano')
    );
  }

  async function editarPlano() {
    const p = structuredClone(estado().plano);
    // habilidades editáveis: só da lista oficial da matéria na série (o servidor confere de novo)
    let oficiais = [];
    try {
      oficiais = (await get(`bncc?materia=${encodeURIComponent(materia())}&serie=${encodeURIComponent(t.aula.serie)}`)).habilidades || [];
    } catch { /* sem a lista, as habilidades ficam como estão */ }
    const escolhidas = new Set((p.habilidades_bncc || []).map((h) => h.codigo));
    const MAX_HABILIDADES = 3;
    const caixasBncc = oficiais.map((h) => {
      const caixa = el('input', { type: 'checkbox', value: h.codigo, checked: escolhidas.has(h.codigo) ? 'checked' : null });
      return { caixa, rotulo: el('label', { classe: 'habilidade-opcao', title: h.texto }, [caixa, el('span', {}, [el('strong', { texto: h.codigo }), ` ${h.resumo || h.texto}`])]) };
    });
    const limitarBncc = () => {
      const n = caixasBncc.filter((x) => x.caixa.checked).length;
      for (const x of caixasBncc) x.caixa.disabled = !x.caixa.checked && n >= MAX_HABILIDADES;
    };
    caixasBncc.forEach((x) => x.caixa.addEventListener('change', limitarBncc));
    limitarBncc();
    const blocoBncc = oficiais.length
      ? el('fieldset', { classe: 'campo grupo-habilidades' }, [el('legend', { texto: `Habilidades da BNCC (até ${MAX_HABILIDADES}, lista oficial da série)` }), el('div', { classe: 'lista-habilidades' }, caixasBncc.map((x) => x.rotulo))])
      : null;
    const linhas = (v) => (v || []).join('\n');
    const area = (v, rows = 3) => el('textarea', { rows }, []).valueOf();
    const c = {
      titulo: el('input', { value: p.titulo || '' }),
      duracao: el('input', { value: p.duracao || '' }),
      objetivos: area(),
      previos: area(),
      recursos: area(),
      avaliacao: area(),
      tarefa: area(2),
      adaptacoes: area(),
    };
    c.objetivos.value = linhas(p.objetivos);
    c.previos.value = linhas(p.conhecimentos_previos);
    c.recursos.value = linhas(p.recursos);
    c.avaliacao.value = p.avaliacao || '';
    c.tarefa.value = p.tarefa_casa || '';
    c.adaptacoes.value = p.adaptacoes || '';
    const etapas = (p.etapas || []).map((e) => {
      const tempo = el('input', { value: e.duracao || '' });
      const desc = el('textarea', { rows: 2 });
      desc.value = e.descricao || '';
      return { e, tempo, desc };
    });
    const j = janela('Editar plano de aula', [
      campo('Título', c.titulo), campo('Duração', c.duracao),
      blocoBncc,
      campo('Objetivos (um por linha)', c.objetivos), campo('Conhecimentos prévios (um por linha)', c.previos), campo('Recursos (um por linha)', c.recursos),
      el('h3', { texto: 'Etapas' }),
      ...etapas.map(({ e, tempo, desc }) => el('fieldset', { classe: 'etapa-edicao' }, [el('legend', { texto: e.nome }), campo('Tempo', tempo), campo('Como fazer', desc)])),
      campo('Avaliação', c.avaliacao), campo('Tarefa de casa', c.tarefa), campo('Adaptações', c.adaptacoes),
    ], {
      larga: true,
      acoes: [botao('Cancelar', () => j.fechar()), botao('Salvar', ocupado('Salvando…', async () => {
        if (!conferirCampos(conferirTitulo)) return;
        const separar = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean);
        const plano = {
          ...p, titulo: c.titulo.value.trim(), duracao: c.duracao.value.trim(), objetivos: separar(c.objetivos.value),
          conhecimentos_previos: separar(c.previos.value), recursos: separar(c.recursos.value), avaliacao: c.avaliacao.value.trim(),
          tarefa_casa: c.tarefa.value.trim(), adaptacoes: c.adaptacoes.value.trim(),
          ...(oficiais.length ? { habilidades_bncc: caixasBncc.filter((x) => x.caixa.checked).map((x) => ({ codigo: x.caixa.value })) } : {}),
          etapas: etapas.map(({ e, tempo, desc }) => ({ ...e, duracao: tempo.value.trim(), descricao: desc.value.trim() })),
        };
        try {
          t.aula = (await patch(`aulas/${t.aula.id}`, { plano })).aula;
          j.fechar();
          aviso('Plano salvo.');
          desenharTudo();
        } catch (erro) {
          aviso(erro.message, 'erro');
        }
      }), 'botao botao-primario')],
    });
    const conferirTitulo = conferirNaHora(c.titulo, regraTexto('Dê um título ao plano.'));
  }

  // ---------- slides ----------
  function abaSlides() {
    const e = estado();
    const deck = e.slides;
    const SECOES = secoesDaMateria(materia());
    const feitas = SECOES.filter((s) => e.secoes?.[s.id]?.length).length;
    const gerando = ativa('slides');
    const textoGerar = deck ? 'Gerar slides de novo' : feitas ? `Gerar partes que faltam (${SECOES.length - feitas})` : 'Gerar slides';
    conteudo.append(barraAcoes(
      e.plano && !gerando ? botao(textoGerar, ocupado('Iniciando…', () => gerar('slides', Boolean(deck))), deck ? 'botao' : 'botao botao-primario') : null,
      deck ? botao('▶ Apresentar', apresentar, 'botao botao-primario') : null,
      deck ? botao('Baixar .pptx', ocupado('Gerando .pptx…', () => exportarPptx(deck, entrada(), { aoFaltarImagem: (n) => aviso(`A imagem do slide ${n.join(', ')} não foi baixada e ficou fora do arquivo.`, 'erro') }).catch((erro) => aviso(erro.message, 'erro')))) : null,
    ));
    if (!deck) {
      conteudo.append(vazio(!e.plano ? 'Gere o plano de aula primeiro.' : gerando ? 'Os slides estão sendo gerados, várias partes ao mesmo tempo…' : 'Os slides são criados a partir do plano: introdução, teoria, fórmulas, aplicações e prática.'));
      return;
    }
    const marcados = deck.slides.filter((s) => s.revisao?.length).length;
    anexar(conteudo,
      marcados ? el('p', { classe: 'aviso aviso-atencao', role: 'status', texto: `A revisão automática marcou ${marcados} slide${marcados > 1 ? 's' : ''} com possível erro de fato, data ou anacronismo. Confira os slides com "⚠ Revisar" e corrija com ✏️ ou 🔄.` }) : null,
      el('p', { classe: 'dica', texto: 'Na apresentação, use as setas ou os botões para avançar, S para as anotações do professor e F para tela cheia. Use ✏️ para editar, 🖼️ para colocar uma imagem e 🔄 para pedir outra versão de um slide.' }),
      el('div', { classe: 'grade-slides' }, deck.slides.map((s, i) => {
        const sec = montarSlide(s, { fragmentos: false });
        sec.querySelector('.notes')?.remove();
        const editavel = !['capa', 'secao'].includes(s.tipo);
        return el('figure', { classe: 'miniatura' }, [
          el('div', { classe: `miniatura-slide miniatura-${s.tipo || 'conteudo'}` }, [...sec.childNodes]),
          el('figcaption', {}, [
            el('div', { classe: 'acoes-slide' }, [
              el('strong', { texto: `${i + 1}` }),
              editavel ? rotular(botao('✏️', () => editarSlide(i), 'botao-icone'), `Editar slide ${i + 1}`) : null,
              s.tipo === 'conteudo' ? rotular(botao('🖼️', () => imagemDoSlide(i), 'botao-icone'), `${s.imagem ? 'Trocar' : 'Colocar'} imagem no slide ${i + 1}`) : null,
              ['conteudo', 'exemplo', 'exercicio'].includes(s.tipo) ? rotular(botao('🔄', ocupado('⏳', () => refazerSlide(i)), 'botao-icone'), `Refazer slide ${i + 1} com a IA`) : null,
            ]),
            s.revisao?.length ? el('div', { classe: 'revisar-slide', role: 'note' }, [
              el('strong', { texto: '⚠ Revisar' }),
              el('ul', {}, s.revisao.map((r) => el('li', { texto: `${r.problema}${r.correcao ? ` Sugestão: ${r.correcao}` : ''}` }))),
            ]) : null,
            el('span', { texto: s.notas || '' }),
          ]),
        ]);
      })),
      avaliar('slides')
    );
  }

  function apresentar() {
    try { guardarSlides(localStorage, t.aula.id, estado().slides); } catch { /* sem armazenamento */ }
    window.open(`slides.html?aula=${encodeURIComponent(t.aula.id)}`, '_blank');
  }

  function editarSlide(i) {
    const deck = structuredClone(estado().slides);
    const s = deck.slides[i];
    const linhas = (v) => (v || []).join('\n');
    const campos = {};
    const add = (chave, rotulo, valor, multiline = false) => {
      const c = multiline ? el('textarea', { rows: 4 }) : el('input');
      c.value = valor || '';
      campos[chave] = c;
      return campo(rotulo, c);
    };
    const corpo = [add('titulo', 'Título', s.titulo)];
    if (['conteudo', 'resumo'].includes(s.tipo)) corpo.push(add('topicos', 'Tópicos (um por linha)', linhas(s.topicos), true));
    if (s.tipo === 'conteudo') corpo.push(add('destaque', 'Ideia-chave (opcional)', s.destaque), add('formula', 'Fórmula em LaTeX (opcional)', s.formula));
    if (['exemplo', 'exercicio'].includes(s.tipo)) corpo.push(add('enunciado', 'Enunciado', s.enunciado, true));
    if (s.tipo === 'exemplo') corpo.push(add('passos', 'Passos (um por linha)', linhas(s.passos), true));
    if (['exemplo', 'exercicio'].includes(s.tipo)) corpo.push(add('resposta', 'Resposta', s.resposta));
    corpo.push(add('notas', 'Anotações do professor', s.notas, true));
    corpo.push(el('p', { classe: 'dica', texto: 'Fórmulas no meio do texto: escreva entre cifrões, ex.: $x^2 + 1$.' }));
    const j = janela(`Editar slide ${i + 1}`, corpo, {
      larga: true,
      acoes: [botao('Cancelar', () => j.fechar()), botao('Salvar', ocupado('Salvando…', async () => {
        const separar = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean);
        for (const [k, c] of Object.entries(campos)) {
          const v = c.value.trim();
          s[k] = ['topicos', 'passos'].includes(k) ? separar(v) : v || undefined;
        }
        delete s.revisao; // o professor revisou este slide
        try {
          t.aula = (await patch(`aulas/${t.aula.id}`, { slides: deck })).aula;
          j.fechar();
          aviso('Slide salvo.');
          desenharAba();
        } catch (erro) {
          aviso(erro.message, 'erro');
        }
      }), 'botao botao-primario')],
    });
  }

  function imagemDoSlide(i) {
    const slide = estado().slides.slides[i];
    escolherImagem({
      slide, numero: i + 1, assunto: t.aula.assunto, aulaId: t.aula.id,
      salvar: async (imagem) => {
        const deck = structuredClone(estado().slides);
        if (imagem) deck.slides[i].imagem = imagem;
        else delete deck.slides[i].imagem;
        t.aula = (await patch(`aulas/${t.aula.id}`, { slides: deck })).aula;
        desenharAba();
        if (imagem && !t.aula.estado.slides.slides[i].imagem) throw new Error('Esta imagem não pôde ser usada. Escolha outra.');
      },
    });
  }

  async function refazerSlide(i) {
    const pedido = await perguntar(`Refazer o slide ${i + 1}`, 'O que mudar? (opcional)', { placeholder: 'Ex.: usar um exemplo com dinheiro; deixar mais simples', textoOk: 'Refazer' });
    if (pedido === null) return;
    const terminar = esperarEm(conteudo.querySelectorAll('.miniatura')[i], 'Refazendo este slide…');
    try {
      const { slide } = await post(`aulas/${t.aula.id}/regerar-slide`, { indice: i, pedido });
      t.aula.estado.slides.slides[i] = slide;
      aviso('Slide refeito.');
      desenharAba();
    } catch (erro) {
      terminar();
      aviso(erro.message, 'erro');
    }
  }

  // ---------- avaliação ----------
  const questoesDaVersao = () => {
    const e = estado();
    if (t.versao !== 'original' && e.versoes?.[t.versao]) return e.versoes[t.versao];
    return e.prova?.questoes || [];
  };

  function abaAvaliacao() {
    const e = estado();
    const prova = e.prova;
    const gerando = ativa('prova');
    const iniciada = Object.keys(e.questoes || {}).length > 0;
    conteudo.append(barraAcoes(
      e.plano && !gerando ? botao(prova ? 'Gerar outra avaliação' : iniciada ? 'Continuar a avaliação' : 'Gerar avaliação', ocupado('Iniciando…', () => gerar('prova', Boolean(prova))), prova ? 'botao' : 'botao botao-primario') : null,
      e.plano && !gerando ? botao('🧩 Montar do banco', ocupado('Abrindo…', () => montarDoBanco(contexto))) : null,
      e.plano && !gerando ? botao('➕ Do banco de questões', ocupado('Abrindo…', adicionarDoBanco)) : null,
      prova ? botao('🔀 Versões A e B', ocupado('Criando…', criarVersoes)) : null,
      prova ? botao('Imprimir para os alunos', () => imprimir('prova')) : null,
      prova ? botaoCabecalho() : null,
    ));
    if (!prova) {
      conteudo.append(vazio(!e.plano ? 'Gere o plano de aula primeiro.' : gerando ? 'A avaliação está sendo gerada…' : 'A avaliação é criada a partir do plano, com revisão automática. Confira o gabarito antes de aplicar.'));
      return;
    }
    if (e.versoes) {
      const s = seletor([['original', 'Original'], ['A', 'Versão A'], ['B', 'Versão B']], t.versao);
      s.addEventListener('change', () => { t.versao = s.value; desenharAba(); });
      conteudo.append(el('div', { classe: 'linha-versao' }, [campo('Mostrar', s), el('p', { classe: 'dica', texto: 'A versão B tem as mesmas questões em outra ordem e com as alternativas embaralhadas.' })]));
    }
    const original = t.versao === 'original';
    conteudo.append(
      el('div', { classe: 'documento', 'data-imprimir': 'prova' }, [
        ...cabecalhoDoc(`${prova.titulo}${original ? '' : ` — Versão ${t.versao}`}`),
        // a data já vai no cabeçalho de impressão: aqui, só o que o aluno preenche
        el('div', { classe: 'linha-aluno' }, [el('span', { texto: 'Nome: ' }), el('span', { texto: 'Nº:' })]),
        paragrafo(prova.instrucoes),
        el('ol', { classe: 'questoes' }, questoesDaVersao().map((q) => el('li', { classe: 'questao', 'data-questao': q.numero }, [
          el('p', { texto: q.enunciado }),
          q.alternativas?.length ? el('ol', { classe: 'alternativas', type: 'A' }, q.alternativas.map((x) => el('li', { texto: x }))) : el('div', { classe: 'espaco-resposta' }),
          original ? el('div', { classe: 'acoes-questao' }, [botao('✏️ Editar', () => editarQuestao(q.numero), 'botao botao-pequeno'), botao('🔄 Trocar', ocupado('Trocando…', () => trocarQuestao(q.numero)), 'botao botao-pequeno')]) : null,
        ]))),
      ]),
      avaliar('prova')
    );
  }

  function editarQuestao(numero) {
    const prova = structuredClone(estado().prova);
    const q = prova.questoes.find((x) => x.numero === numero);
    const enunciado = el('textarea', { rows: 4 });
    enunciado.value = q.enunciado;
    const alternativas = el('textarea', { rows: 5 });
    alternativas.value = (q.alternativas || []).join('\n');
    const resposta = el('input', { value: q.resposta || '' });
    const resolucao = el('textarea', { rows: 4 });
    resolucao.value = (q.resolucao || []).join('\n');
    // uma regra só (validarEdicaoDeQuestao): cada mensagem aparece no campo a que se refere
    const lerEdicao = () => validarEdicaoDeQuestao({ tipo: q.tipo, enunciado: enunciado.value, resposta: resposta.value, alternativas: alternativas.value.split('\n') });
    const erroDe = (inicio) => () => lerEdicao().erros.find((x) => inicio.test(x)) || '';
    const j = janela(`Editar questão ${numero}`, [
      campo('Enunciado', enunciado),
      q.tipo === 'multipla' ? campo('Alternativas (uma por linha, de A a E)', alternativas) : null,
      campo(q.tipo === 'multipla' ? 'Resposta (letra)' : 'Resposta', resposta),
      campo('Resolução (um passo por linha)', resolucao),
    ], {
      larga: true,
      acoes: [botao('Cancelar', () => j.fechar()), botao('Salvar', ocupado('Salvando…', async () => {
        const separar = (v) => v.split('\n').map((x) => x.trim()).filter(Boolean);
        // confere no navegador antes do PATCH: texto vazio, alternativas e letra da resposta
        const { questao } = lerEdicao();
        if (!conferirCampos(...conferidores)) return;
        // a edição muda o gabarito: versões A/B e a correção em lote já feitas deixam de valer (o servidor as apaga)
        const perde = perdasDoGabarito();
        if (perde.length && !(await confirmar(`Salvar esta edição apaga ${perde.join(' e ')} desta avaliação. Depois você pode criar as versões e corrigir de novo. Continuar?`, 'Salvar e apagar'))) return;
        Object.assign(q, { ...questao, resolucao: separar(resolucao.value), verificacao: { confere: true, editada: true } });
        try {
          t.aula = (await patch(`aulas/${t.aula.id}`, { prova })).aula;
          j.fechar();
          aviso(perde.length ? `Questão salva. Foram apagadas: ${perde.join(' e ')}.` : 'Questão salva.');
          desenharAba();
        } catch (erro) {
          aviso(erro.message, 'erro');
        }
      }), 'botao botao-primario')],
    });
    const conferidores = [
      conferirNaHora(enunciado, erroDe(/enunciado/)),
      ...(q.tipo === 'multipla' ? [conferirNaHora(alternativas, erroDe(/^(Uma questão|Use no máximo)/))] : []),
      conferirNaHora(resposta, erroDe(/^A resposta/)),
    ];
  }

  /** O que uma mudança no gabarito apaga (o servidor apaga junto): versões A/B e a correção em lote. */
  const perdasDoGabarito = () => perdasAoMudarGabarito(estado());
  const confirmarPerdas = async (perde, acao) => !perde.length
    || confirmar(`${acao} apaga ${perde.join(' e ')} desta avaliação. Depois você pode criar as versões e corrigir de novo. Continuar?`, 'Continuar');

  async function trocarQuestao(numero) {
    if (!(await confirmarPerdas(perdasDoGabarito(), 'Trocar a questão'))) return;
    const pedido = await perguntar(`Trocar a questão ${numero}`, 'Algum pedido? (opcional)', { placeholder: 'Ex.: mais fácil; contextualizada com esportes', textoOk: 'Trocar' });
    if (pedido === null) return;
    const terminar = esperarEm(conteudo.querySelector(`[data-questao="${numero}"]`), 'Criando outra questão…');
    try {
      const { questao } = await post(`aulas/${t.aula.id}/regerar-questao`, { numero, pedido });
      const lista_ = t.aula.estado.prova.questoes;
      lista_[lista_.findIndex((x) => x.numero === numero)] = questao;
      t.aula.estado.versoes = null;
      t.aula.estado.correcao = null; // o servidor também apagou
      t.rascunhoCorrecao = null;
      aviso('Questão trocada. Confira a resposta no gabarito.');
      desenharAba();
    } catch (erro) {
      terminar();
      aviso(erro.message, 'erro');
    }
  }

  async function criarVersoes() {
    // novas versões embaralham a B de outro jeito: as versões atuais e a correção em lote deixam de valer
    if (!(await confirmarPerdas(perdasDoGabarito(), 'Criar novas versões'))) return;
    try {
      const { versoes } = await post(`aulas/${t.aula.id}/versoes`);
      t.aula.estado.versoes = versoes;
      t.aula.estado.correcao = null;
      t.rascunhoCorrecao = null;
      t.versao = 'B';
      aviso('Versões A e B criadas.');
      desenharAba();
    } catch (erro) {
      aviso(erro.message, 'erro');
    }
  }

  async function adicionarDoBanco() {
    let questoes;
    try {
      questoes = (await get(`questoes?serie=${t.aula.serie}&materia=${materia()}`)).questoes.filter((q) => q.aula_id !== t.aula.id);
    } catch (erro) {
      return aviso(erro.message, 'erro');
    }
    if (!questoes.length) return aviso('Seu banco ainda não tem questões de outras aulas desta série.');
    const marcadas = new Set();
    // "Adicionar" só vale com pelo menos uma questão marcada
    const adicionar = botao('Adicionar', ocupado('Adicionando…', async () => {
      if (!(await confirmarPerdas(perdasDoGabarito(), 'Adicionar questões'))) return;
      try {
        const { prova } = await post(`aulas/${t.aula.id}/questoes-do-banco`, { ids: [...marcadas] });
        t.aula.estado.prova = prova;
        t.aula.estado.versoes = null;
        t.aula.estado.correcao = null;
        t.rascunhoCorrecao = null;
        j.fechar();
        aviso('Questões adicionadas.');
        desenharAba();
      } catch (erro) {
        aviso(erro.message, 'erro');
      }
    }), 'botao botao-primario');
    function atualizarAdicionar() {
      adicionar.disabled = marcadas.size === 0;
      adicionar.title = marcadas.size ? '' : 'Marque ao menos uma questão';
    }
    atualizarAdicionar();
    const j = janela('Adicionar questões do banco', [
      el('p', { classe: 'dica', texto: `Questões de ${rotuloAula(t.aula)} das suas outras avaliações.` }),
      el('div', { classe: 'lista-banco' }, questoes.map((q) => {
        const caixa = el('input', { type: 'checkbox' });
        caixa.addEventListener('change', () => { if (caixa.checked) marcadas.add(q.id); else marcadas.delete(q.id); atualizarAdicionar(); });
        return el('label', { classe: 'item-banco' }, [caixa, el('span', {}, [el('small', { classe: 'meta', texto: `${q.assunto} · ${q.tipo === 'multipla' ? 'múltipla escolha' : 'discursiva'}${q.nivel ? ` · ${q.nivel}` : ''}` }), el('span', { texto: q.enunciado })])]);
      })),
    ], {
      larga: true,
      acoes: [botao('Cancelar', () => j.fechar()), adicionar],
    });
    renderizarMatematica(j.corpo);
  }

  // ---------- gabarito ----------
  function abaGabarito() {
    const e = estado();
    const prova = e.prova;
    if (!prova) return conteudo.append(vazio('O gabarito aparece depois que a avaliação for gerada.'));
    const v = e.verificacao;
    const revisar = prova.questoes.filter((q) => q.verificacao && q.verificacao.confere !== true).map((q) => q.numero);
    const editadas = prova.questoes.filter((q) => q.verificacao?.editada);
    const metodo = { 'sympy+ia': 'SymPy + IA', 'unidades+ia': 'unidades + IA', rubrica: 'rubrica do ENEM' }[v?.metodo] || 'IA';
    conteudo.append(
      barraAcoes(botao('Imprimir gabarito', () => imprimir('gabarito')), botaoCabecalho()),
      !v?.concluida
        ? el('p', { classe: 'aviso aviso-atencao', texto: 'Não foi possível conferir o gabarito automaticamente. Revise todas as respostas.' })
        : revisar.length
          ? el('p', { classe: 'aviso aviso-atencao', texto: `Revise ${revisar.length === 1 ? 'a questão' : 'as questões'} ${revisar.join(', ')}: a conferência (${metodo}) chegou a outra resposta ou a questão é nova.` })
          : editadas.length || v.metodo === 'rubrica'
            ? el('p', { classe: 'aviso', texto: 'Confira as questões editadas e as rubricas antes de aplicar a avaliação.' })
            : el('p', { classe: 'aviso aviso-ok', texto: `Gabarito conferido por uma segunda resolução (${metodo}). Todas as respostas bateram.` }),
      el('div', { classe: 'documento', 'data-imprimir': 'gabarito' }, [
        ...cabecalhoDoc(`Gabarito: ${prova.titulo}`),
        e.versoes ? el('table', { classe: 'tabela tabela-versoes' }, [
          el('thead', {}, el('tr', {}, ['Versão', ...e.versoes.A.map((q) => String(q.numero))].map((x) => el('th', { texto: x })))),
          el('tbody', {}, ['A', 'B'].map((r) => el('tr', {}, [el('td', { texto: r }), ...e.versoes[r].map((q) => el('td', { texto: q.tipo === 'multipla' ? q.resposta : '✎' }))]))),
        ]) : null,
        el('ol', { classe: 'questoes' }, prova.questoes.map((q) => {
          const r = q.verificacao && q.verificacao.confere !== true;
          const origem = q.proposta ? 'Rubrica do ENEM' : q.verificacao?.editada ? 'Edição do professor' :
            ({ ia: 'Segunda resolução por IA', sympy: 'Comparação simbólica com SymPy', unidades: 'Comparação de grandezas e unidades' }[q.verificacao?.metodo] || 'Confira a resposta antes de usar');
          return el('li', { classe: `questao ${r ? 'questao-revisar' : ''}` }, [
            el('p', { classe: 'meta', texto: `${q.tipo === 'multipla' ? 'Múltipla escolha' : 'Discursiva'}${q.nivel ? ` · ${q.nivel}` : ''}` }),
            el('p', { texto: q.enunciado }),
            el('p', { classe: 'resposta', texto: `Resposta: ${q.resposta}` }),
            el('p', { classe: 'meta', texto: origem }),
            r && q.verificacao.resposta_verificador ? el('p', { classe: 'divergencia', texto: `A conferência encontrou: ${q.verificacao.resposta_verificador}` }) : null,
            ...(q.verificacao?.alertas || []).map((a) => el('p', { classe: 'divergencia', texto: `Atenção: ${a}` })),
            lista(q.resolucao, true),
          ]);
        })),
      ])
    );
  }

  // ---------- aula interativa ----------
  async function htmlInterativa() {
    if (!t.html) {
      const e = estado();
      t.html = await montarPaginaInterativa(dadosDaPagina({ entrada: entrada(), plano: e.plano, visao: e.visao, deck: e.slides, interativa: e.interativa }));
    }
    return t.html;
  }

  // ---------- correção em lote e desempenho por habilidade ----------
  function abaCorrecao() {
    const e = estado();
    const prova = e.prova;
    const multiplas = prova?.questoes?.filter((q) => q.tipo === 'multipla') || [];
    if (!prova) return conteudo.append(vazio('Gere ou monte a avaliação para corrigir as respostas da turma aqui.'));
    if (multiplas.length) blocoMultipla(multiplas);
    anexar(conteudo, blocoDiscursivas(contexto));
    painelDaCorrecao();
  }

  function blocoMultipla(multiplas) {
    const e = estado();
    const exemplo = `Ana: ${multiplas.map(() => 'A').join(' ')}${e.versoes ? `\n12 (B): ${multiplas.map(() => 'C').join('')}` : ''}`;
    const caixa = el('textarea', { rows: '8', placeholder: exemplo, 'aria-describedby': 'ajuda-correcao' });
    // com linhas erradas na última tentativa, a caixa mantém o texto colado (o professor corrige ali mesmo)
    caixa.value = textoDaCaixaDeCorrecao(e.correcao?.alunos, t.rascunhoCorrecao);
    const errosDaTentativa = el('div', { id: 'erros-correcao' }, (t.rascunhoCorrecao?.erros || []).map((x) => el('p', { classe: 'erro', texto: x })));

    async function corrigir(texto) {
      try {
        const r = await post(`aulas/${t.aula.id}/correcao`, { texto });
        t.aula.estado = { ...t.aula.estado, correcao: r.correcao };
        t.rascunhoCorrecao = r.erros?.length ? { texto, erros: r.erros } : null;
        desenharAba();
        if (r.erros?.length) aviso(`${r.erros.length} linha(s) não foram lidas: confira abaixo. As outras foram corrigidas.`, 'erro');
        else aviso(r.correcao ? 'Correção salva.' : 'Correção apagada.');
      } catch (erro) {
        aviso(erro.message, 'erro');
      }
    }

    conteudo.append(
      el('h2', { texto: 'Correção em lote' }),
      el('p', { id: 'ajuda-correcao', classe: 'dica', texto: `Uma linha por aluno: nome ou número de chamada, dois-pontos e as letras das ${multiplas.length} questões de múltipla escolha, na ordem da prova${e.versoes ? '. Para a versão B, escreva (B) depois do nome' : ''}. Use "-" para questão em branco. Não digite dados sensíveis dos alunos.` }),
      campo('Respostas da turma', caixa),
      errosDaTentativa,
      barraAcoes(
        botao('Corrigir', ocupado('Corrigindo…', () => corrigir(caixa.value)), 'botao botao-primario'),
        e.correcao?.alunos?.length ? botao('Apagar correção', ocupado('Apagando…', async () => { if (await confirmar('Apagar a correção da múltipla escolha desta avaliação?', 'Apagar')) await corrigir(''); })) : null,
      ),
      blocoCartao(contexto, caixa),
    );
  }

  function painelDaCorrecao() {
    const e = estado();
    const { prova } = e;
    if (!e.correcao?.alunos?.length && !notasRevisadas(e.correcao).length) return;
    const pct = (x) => (x == null ? '—' : `${Math.round(x * 100)}%`);
    const decimal = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

    // recalcula a partir das respostas salvas (o gabarito pode ter sido editado depois)
    const r = resumoDaCorrecao(corrigirLote(e.correcao.alunos || [], prova, e.versoes), prova, e.plano, e.correcao);
    const barra = (p) => el('span', { classe: 'barra-acerto', role: 'img', 'aria-label': `${pct(p)} de acerto` }, el('span', { style: `width:${Math.round((p || 0) * 100)}%`, classe: p != null && p < CORTE_REFORCO ? 'abaixo' : '' }));
    anexar(conteudo, // anexar(): a ação de reforço é opcional (append(null) escreveria "null")
      el('h2', { texto: 'Desempenho da turma' }),
      el('div', { classe: 'numeros' }, [
        el('div', { classe: 'numero' }, [el('strong', { texto: String(r.alunos.length) }), el('span', { texto: `${plural(r.alunos.length, 'aluno corrigido', 'alunos corrigidos')}` })]),
        el('div', { classe: 'numero' }, [el('strong', { texto: pct(r.media) }), el('span', { texto: 'média de acertos' })]),
        el('div', { classe: 'numero' }, [el('strong', { texto: String(r.grupoReforco.length) }), el('span', { texto: `abaixo de ${Math.round(CORTE_REFORCO * 100)}%` })]),
      ]),
      el('h3', { texto: 'Desempenho por habilidade da BNCC' }),
      el('table', { classe: 'tabela' }, [
        el('thead', {}, el('tr', {}, ['Habilidade', 'Questões', 'Acerto', ''].map((x) => el('th', { texto: x })))),
        el('tbody', {}, r.porHabilidade.map((h) => el('tr', {}, [
          el('td', {}, [el('strong', { texto: h.codigo || 'Sem habilidade indicada' }), h.descricao ? el('p', { classe: 'dica', texto: h.descricao }) : null].filter(Boolean)),
          el('td', { texto: h.questoes.join(', ') }),
          el('td', { texto: pct(h.percentual) }),
          el('td', {}, barra(h.percentual)),
        ]))),
      ]),
      el('h3', { texto: 'Sugestões de reforço' }),
      el('ul', {}, r.sugestoes.map((s) => el('li', { texto: s }))),
      r.porHabilidade.some((h) => h.percentual != null && h.percentual < CORTE_REFORCO) && t.aula.nivel !== 'reforco'
        ? barraAcoes(botao('Criar versão de reforço desta aula', ocupado('Criando…', async () => {
          try {
            const { aula } = await post(`aulas/${t.aula.id}/duplicar`, { nivel: 'reforco' });
            aviso('Versão de reforço criada: o plano está sendo gerado.');
            ctx.navegar(`#/aula/${aula.id}`);
          } catch (erro) {
            aviso(erro.message, 'erro');
          }
        }), 'botao botao-primario'))
        : null,
      el('h3', { texto: 'Por questão' }),
      el('table', { classe: 'tabela' }, [
        el('thead', {}, el('tr', {}, ['Questão', 'Habilidade', 'Acerto'].map((x) => el('th', { texto: x })))),
        el('tbody', {}, r.porQuestao.map((q) => el('tr', {}, [el('td', { texto: `${q.numero}${q.discursiva ? ' (discursiva)' : ''}` }), el('td', { texto: q.habilidade || '—' }), el('td', { texto: pct(q.percentual) })]))),
      ]),
      el('h3', { texto: 'Por aluno' }),
      el('table', { classe: 'tabela' }, [
        el('thead', {}, el('tr', {}, ['Aluno', 'Versão', 'Acertos', 'Nota (0 a 10)'].map((x) => el('th', { texto: x })))),
        el('tbody', {}, r.alunos.map((a) => el('tr', {}, [
          el('td', { texto: a.nome }), el('td', { texto: a.versao }), el('td', { texto: `${decimal(a.acertos)} de ${a.total}` }),
          el('td', { texto: (a.percentual * 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) }),
        ]))),
      ]),
      el('p', { classe: 'dica', texto: 'Cada discursiva com nota aceita vale até 1 acerto. As que faltam revisar não entram na conta. Para juntar as notas do mesmo aluno, use o mesmo nome ou número nas duas partes.' }),
    );
  }

  function abaInterativa() {
    const e = estado();
    const pronta = Boolean(e.interativa?.jogos) && secoesDaMateria(materia()).every((s) => e.interativa?.secoes?.[s.id]);
    const iniciada = Boolean(e.interativa && (Object.keys(e.interativa.secoes || {}).length || e.interativa.jogos));
    const gerando = ativa('interativa');
    conteudo.append(barraAcoes(
      e.slides && !gerando ? botao(pronta ? 'Gerar de novo' : iniciada ? 'Gerar partes que faltam' : 'Gerar aula interativa', ocupado('Iniciando…', () => gerar('interativa', pronta)), pronta ? 'botao' : 'botao botao-primario') : null,
      pronta ? botao('Abrir em nova aba', ocupado('Abrindo…', abrirInterativa), 'botao botao-primario') : null,
      pronta ? botao('Baixar .html', ocupado('Preparando…', () => baixarInterativa().catch((erro) => aviso(erro.message, 'erro')))) : null,
    ));
    if (!pronta) {
      conteudo.append(vazio(!e.slides ? 'Gere o plano e os slides primeiro: a aula interativa é feita a partir deles.' : gerando ? 'A aula interativa está sendo gerada…' : 'Uma página com a aula em formato de artigo, gráficos que o aluno pode mexer e joguinhos para fixar o assunto.'));
      return;
    }
    conteudo.append(caixaCompartilhar(), avaliar('interativa'));
    const previa = el('iframe', { classe: 'previa-interativa', title: 'Prévia da aula interativa', sandbox: 'allow-scripts allow-popups' });
    const espera = esqueleto('painel', 1, 'Montando a prévia…');
    const moldura = el('div', { classe: 'moldura-previa' }, [previa, espera]);
    conteudo.append(moldura);
    htmlInterativa().then((h) => {
      previa.addEventListener('load', () => espera.remove(), { once: true });
      previa.srcdoc = h;
    }).catch((erro) => mostrarErro(moldura, erro, desenharAba));
  }

  async function abrirInterativa() {
    const janelaNova = window.open('', '_blank');
    let html;
    try {
      html = await htmlInterativa();
    } catch (erro) {
      janelaNova?.close(); // sem isto sobrava uma aba em branco
      return aviso(erro.message, 'erro');
    }
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    if (janelaNova) janelaNova.location.href = url;
    else location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function baixarInterativa() {
    const url = URL.createObjectURL(new Blob([await htmlInterativa()], { type: 'text/html' }));
    const link = el('a', { href: url, download: `Aula interativa - ${t.aula.assunto} - ${rotuloSerie(t.aula.serie)}.html`.replace(/[\\/:*?"<>|]/g, '') });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function caixaCompartilhar() {
    const a = t.aula;
    const link = a.slug ? `${location.origin}/a/${a.slug}` : '';
    const alternarPublica = el('input', { type: 'checkbox', checked: a.publica ? 'checked' : null });
    const alternarComunidade = el('input', { type: 'checkbox', checked: a.comunidade ? 'checked' : null });
    // aqui NÃO há otimismo: publicar expõe a aula a outras pessoas e o link nasce no servidor
    const publicar = async (campos) => {
      alternarPublica.disabled = true;
      alternarComunidade.disabled = true;
      publicando.hidden = false;
      try {
        t.aula = (await post(`aulas/${a.id}/publicar`, campos)).aula;
        aviso('Atualizado.');
        desenharAba();
      } catch (erro) {
        aviso(erro.message, 'erro');
        desenharAba();
      }
    };
    alternarPublica.addEventListener('change', () => publicar({ publica: alternarPublica.checked }));
    alternarComunidade.addEventListener('change', () => publicar({ comunidade: alternarComunidade.checked }));

    const publicando = el('p', { classe: 'dica', role: 'status', hidden: 'hidden', texto: 'Salvando o compartilhamento…' });

    const qr = el('canvas', { classe: 'qr', width: 220, height: 220, 'aria-label': 'QR Code do link da aula' });
    const qrPronto = a.publica && link ? desenharQr(qr, link) : Promise.resolve(false); // resolve true quando o QR foi desenhado
    const titulo = a.titulo || a.assunto;
    return el('div', { classe: 'compartilhar' }, [
      el('label', { classe: 'opcao' }, [alternarPublica, el('strong', { texto: 'Link para os alunos' }), el('span', { classe: 'dica', texto: ' (os alunos abrem no celular, sem login; os resultados dos jogos chegam para você)' })]),
      a.publica ? el('div', { classe: 'link-publico' }, [
        el('div', {}, [
          el('input', { value: link, readonly: 'readonly', 'aria-label': 'Link da aula' }),
          el('div', { classe: 'acoes acoes-esquerda' }, [
            botao('Copiar link', () => navigator.clipboard.writeText(link).then(() => aviso('Link copiado.'), () => aviso('Não foi possível copiar.', 'erro'))),
            el('a', { classe: 'botao', target: '_blank', rel: 'noopener', href: `https://classroom.google.com/share?url=${encodeURIComponent(link)}&title=${encodeURIComponent(titulo)}`, texto: 'Postar no Google Classroom' }),
            el('a', { classe: 'botao', target: '_blank', rel: 'noopener', href: `https://wa.me/?text=${encodeURIComponent(`${titulo}: ${link}`)}`, texto: 'Enviar no WhatsApp' }),
            botao('Baixar QR Code', ocupado('Preparando…', async () => {
              if (!(await qrPronto)) return aviso('O QR Code ainda não está pronto. Tente de novo em instantes.', 'erro');
              // o link precisa estar no documento para o clique funcionar em todos os navegadores
              const l = el('a', { href: qr.toDataURL('image/png'), download: nomeDeArquivoSeguro(`QR - ${titulo}`, 'png') });
              document.body.append(l);
              l.click();
              l.remove();
            })),
          ]),
        ]),
        qr,
      ]) : null,
      el('label', { classe: 'opcao' }, [alternarComunidade, el('strong', { texto: 'Compartilhar na comunidade' }), el('span', { classe: 'dica', texto: ' (outros professores podem ver, curtir e usar esta aula)' })]),
      publicando,
    ]);
  }

  async function desenharQr(canvas, texto) {
    try {
      if (!window.qrcode) {
        await new Promise((ok, falha) => {
          const s = el('script', { src: QR_JS });
          s.onload = ok;
          s.onerror = () => falha(new Error('Não foi possível carregar o gerador de QR Code.'));
          document.head.append(s);
        });
      }
      const qr = window.qrcode(0, 'M');
      qr.addData(texto);
      qr.make();
      const n = qr.getModuleCount();
      const ctx2 = canvas.getContext('2d');
      const margem = 4;
      const tam = canvas.width / (n + margem * 2);
      ctx2.fillStyle = '#fff';
      ctx2.fillRect(0, 0, canvas.width, canvas.height);
      ctx2.fillStyle = '#1d2733';
      for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) if (qr.isDark(l, c)) ctx2.fillRect((c + margem) * tam, (l + margem) * tam, Math.ceil(tam), Math.ceil(tam));
      return true;
    } catch (erro) {
      aviso(erro.message, 'erro');
      return false;
    }
  }

  // ---------- resultados ----------
  async function abaResultados() {
    if (!t.aula.publica) {
      conteudo.append(vazio('Ative o "Link para os alunos" na aba Aula interativa. Quando os alunos terminarem os jogos, os resultados aparecem aqui.'));
      return;
    }
    const area = el('div', {}, esqueleto('painel', 1, 'Carregando os resultados…'));
    conteudo.append(area);
    try {
      const r = await get(`aulas/${t.aula.id}/resultados`);
      if (!r.envios) return substituir(area, vazio('Nenhum aluno enviou resultados ainda.'));
      substituir(area,
        el('div', { classe: 'numeros' }, [
          el('div', { classe: 'numero' }, [el('strong', { texto: String(r.envios) }), el('span', { texto: plural(r.envios, 'envio') })]),
          el('div', { classe: 'numero' }, [el('strong', { texto: `${Math.round(r.media * 100)}%` }), el('span', { texto: 'média de acertos' })]),
        ]),
        r.mais_errados.length ? el('div', {}, [
          el('h3', { texto: 'O que a turma mais errou' }),
          el('ol', { classe: 'mais-errados' }, r.mais_errados.map((m) => el('li', {}, [el('span', { texto: m.texto }), el('strong', { texto: ` — ${Math.round(m.percentual * 100)}% erraram` })]))),
          el('p', { classe: 'dica', texto: 'Use estes itens para retomar o conteúdo na próxima aula.' }),
        ]) : null,
        el('h3', { texto: 'Alunos' }),
        el('table', { classe: 'tabela' }, [
          el('thead', {}, el('tr', {}, ['Aluno', 'Acertos', 'Quando'].map((x) => el('th', { texto: x })))),
          el('tbody', {}, r.alunos.map((x) => el('tr', {}, [el('td', { texto: x.apelido }), el('td', { texto: `${x.acertos} de ${x.total}` }), el('td', { texto: new Date(x.em).toLocaleString('pt-BR', { timeZone: 'America/Manaus', dateStyle: 'short', timeStyle: 'short' }) })]))),
        ])
      );
      renderizarMatematica(area);
    } catch (erro) {
      mostrarErro(area, erro, desenharAba);
    }
  }

  // ---------- ações gerais ----------
  function imprimir(qual) {
    document.body.dataset.imprimir = qual;
    window.print();
  }

  function criarVersao() {
    const nivel = seletor([['copia', 'Mesmo nível'], ...NIVEIS.filter(([v]) => v !== t.aula.nivel).map(([v, r]) => [v, `Versão ${r}`])], 'copia');
    const series = (materiaPorId(materia())?.etapas || [etapa()]).flatMap((e) => etapaPorId(e).series);
    const serie = seletor(series.map((s) => [String(s), rotuloSerie(s, { longo: true })]), String(t.aula.serie));
    const turma = seletor([['', 'Sem turma'], ...t.turmas.map((x) => [x.id, x.nome])], t.aula.turma_id || '');
    const j = janela('Criar versão ou adaptar esta aula', [
      campo('Nível', nivel, 'Mesmo nível e mesma série: cópia idêntica para editar. Outro nível ou outra série: um novo plano adaptado; depois você gera os slides, a avaliação e a aula interativa.'),
      campo('Série', serie, 'Habilidades da BNCC que não existem na nova série são retiradas.'),
      campo('Turma', turma),
    ], {
      acoes: [botao('Cancelar', () => j.fechar()), botao('Criar', ocupado('Criando…', async () => {
        try {
          const { aula } = await post(`aulas/${t.aula.id}/duplicar`, { nivel: nivel.value === 'copia' ? t.aula.nivel : nivel.value, serie: serie.value, turma_id: turma.value || null });
          j.fechar();
          aviso('Versão criada.');
          ctx.navegar(`#/aula/${aula.id}`);
        } catch (erro) {
          aviso(erro.message, 'erro');
        }
      }), 'botao botao-primario')],
    });
  }

  async function excluir() {
    if (!(await confirmar(`Excluir a aula "${t.aula.titulo || t.aula.assunto}"? O plano, os slides, a avaliação e os resultados dos alunos serão apagados e não dá para desfazer.`, 'Excluir definitivamente'))) return;
    try {
      await del(`aulas/${t.aula.id}`);
      aviso('Aula excluída.');
      ctx.navegar('#/aulas');
    } catch (erro) {
      aviso(erro.message, 'erro');
    }
  }

  // ---------- início ----------
  desenharTudo();
  t.tarefas.filter((x) => ['pendente', 'rodando'].includes(x.status)).forEach(acompanhar);
  return () => t.paradas.forEach((p) => p()); // ao sair da tela, para de acompanhar
}
