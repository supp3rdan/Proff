// Fluxo de geração. Recebe o cliente de IA (criarClienteLLM) como parâmetro,
// então funciona igual no servidor e no navegador.
import {
  promptVisaoGeral,
  promptPlano,
  promptMaterial,
  promptFormatar,
  promptQuestoes,
  promptResolver,
  promptComparar,
  promptArtigo,
  promptVisualizacoes,
  promptJogos,
  promptSequencia,
  promptPlanejamento,
  promptPlanejamentoAnual,
  promptRevisaoFactual,
  promptRegerarSlide,
  promptRegerarQuestao,
  promptCorrigirDiscursivas,
  promptCorrigirRedacao,
} from './prompts.js?v=__VERSAO__';
import { validarArtigoSecao, validarVisualizacoes, validarJogos } from './interativa.js?v=__VERSAO__';
import { SECOES, normalizarSlidesDaSecao } from './estrutura.js?v=__VERSAO__';
import {
  compararGrandezas, validarQuestoesDaMateria, nomeDoValidador, garantirSegurancaNosSlides, garantirSegurancaNoPlano,
  marcarDatasNosSlides, avisosDoPlano, marcarEquacoesNosSlides, prepararRedacao, NATUREZA,
  validarRevisaoFactual, marcarRevisaoNosSlides, RUBRICA_ENEM, NOTAS_ENEM,
} from './validadores.js?v=__VERSAO__';
import {
  IDS_ETAPAS, etapaDaSerie, etapaPorId, materiaPorId, materiaNaEtapa, nomeMateria, MATERIA_PADRAO,
} from './catalogo.js?v=__VERSAO__';
import { criteriosDaQuestao, validarSugestaoDiscursiva, validarSugestaoRedacao } from './discursivas.js?v=__VERSAO__';
import { habilidadesDe, relevantes, competenciaEspecifica } from './bncc.js?v=__VERSAO__';

export { montarApresentacao } from './estrutura.js?v=__VERSAO__';

const IDS_SECOES = SECOES.map((s) => s.id);

// Partes da aula com contas (exemplos resolvidos e exercícios) usam o modelo de matemática.
const SECOES_COM_CONTAS = ['aplicacoes', 'pratica'];

const materiaDe = (entrada) => (materiaPorId(entrada?.materia) ? entrada.materia : MATERIA_PADRAO);
/** Modelo de raciocínio só onde há contas (Matemática); nas demais matérias, o modelo de texto. */
const perfilDaMateria = (entrada) => materiaPorId(materiaDe(entrada)).perfil;
const perfilDaSecao = (entrada, secao) => (SECOES_COM_CONTAS.includes(secao) ? perfilDaMateria(entrada) : 'texto');

export class ErroEntrada extends Error {}

export const NIVEIS_VALIDOS = ['regular', 'reforco', 'avancado', 'inclusao'];
export const LIMITES = { assunto: 150, observacoes: 1500, habilidades: 3 };

/**
 * Confere etapa, série, matéria e habilidades contra o catálogo e a BNCC oficial.
 * Sem etapa/matéria (clientes antigos), vale a etapa da série e Matemática.
 */
export function validarTurmaEMateria(corpo) {
  const serie = String(corpo?.serie ?? '').trim();
  const etapa = String(corpo?.etapa || etapaDaSerie(serie) || '');
  const materia = String(corpo?.materia || MATERIA_PADRAO);
  if (!etapaDaSerie(serie)) throw new ErroEntrada('Escolha a série: 6º ao 9º ano ou 1ª a 3ª série.');
  if (!IDS_ETAPAS.includes(etapa)) throw new ErroEntrada('Escolha a etapa: Fundamental 2 ou Ensino Médio.');
  if (etapaDaSerie(serie) !== etapa) throw new ErroEntrada(etapa === 'medio' ? 'Escolha a série (1ª, 2ª ou 3ª).' : 'Escolha o ano (6º ao 9º).');
  if (!materiaPorId(materia)) throw new ErroEntrada('Escolha a matéria.');
  if (!materiaNaEtapa(materia, etapa)) throw new ErroEntrada(`${nomeMateria(materia)} não faz parte do ${etapaPorId(etapa).nome}.`);
  return { etapa, serie, materia };
}

export function validarEntrada(corpo) {
  const { etapa, serie, materia } = validarTurmaEMateria(corpo);
  const assunto = String(corpo?.assunto ?? '').trim();
  const observacoes = String(corpo?.observacoes ?? '').trim();
  const nivel = String(corpo?.nivel || 'regular');

  if (!assunto) throw new ErroEntrada('Informe o assunto.');
  if (assunto.length > LIMITES.assunto) throw new ErroEntrada(`O assunto deve ter no máximo ${LIMITES.assunto} caracteres.`);
  if (observacoes.length > LIMITES.observacoes) throw new ErroEntrada(`As observações devem ter no máximo ${LIMITES.observacoes} caracteres.`);
  if (!NIVEIS_VALIDOS.includes(nivel)) throw new ErroEntrada('Nível inválido.');

  const pedidas = [...new Set((Array.isArray(corpo?.habilidades) ? corpo.habilidades : []).map((c) => String(c).trim().toUpperCase()))];
  if (pedidas.length > LIMITES.habilidades) throw new ErroEntrada(`Escolha no máximo ${LIMITES.habilidades} habilidades da BNCC.`);
  const oficiais = new Set(habilidadesDe({ materia, serie }).map((h) => h.codigo));
  const fora = pedidas.filter((c) => !oficiais.has(c));
  if (fora.length) throw new ErroEntrada(`Habilidade fora da BNCC de ${nomeMateria(materia, etapa)} nesta série: ${fora.join(', ')}.`);

  return { etapa, serie, materia, habilidades: pedidas, assunto, observacoes, nivel };
}

/** Entrada dos prompts a partir de uma aula salva (aulas antigas: Matemática do Ensino Médio). */
export const entradaDaAula = (a) => ({
  etapa: a.etapa || etapaDaSerie(a.serie) || 'medio',
  serie: String(a.serie),
  materia: a.materia || MATERIA_PADRAO,
  habilidades: Array.isArray(a.habilidades) ? a.habilidades : [],
  assunto: a.assunto,
  observacoes: a.observacoes || '',
  nivel: a.nivel || 'regular',
});

// ---------- plano: visão geral → plano ----------

export async function gerarVisaoGeral(llm, entrada) {
  const { dados, provedor } = await llm.gerarJSON({ ...promptVisaoGeral(entrada), tarefa: 'visao', temperatura: 0.4, perfil: 'texto' });
  return { visao: dados, provedor };
}

/**
 * @param {object} [extras]
 * @param {Array<{codigo, texto}>} [extras.bncc]  lista oficial (padrão: BNCC da matéria na série)
 * @param {object} [extras.referencia]  plano bem avaliado de assunto parecido (exemplo de qualidade)
 */
export async function gerarPlano(llm, entrada, visao, extras = {}) {
  const lista = extras.bncc || habilidadesDe(entrada);
  // a IA vê só as habilidades que mais combinam com o assunto (menos tokens); a conferência usa a lista toda
  const candidatas = relevantes(lista, `${entrada.assunto} ${entrada.observacoes || ''}`, 20);
  const { dados, provedor } = await llm.gerarJSON({ ...promptPlano(entrada, visao, { ...extras, bncc: candidatas }), tarefa: 'plano', perfil: 'texto' });
  if (!Array.isArray(dados.etapas) || !dados.etapas.length) throw new Error('Plano gerado sem etapas.');
  dados.habilidades_bncc = conferirBncc([...(entrada.habilidades || []).map((codigo) => ({ codigo })), ...(dados.habilidades_bncc || [])], lista);
  const plano = NATUREZA.includes(materiaDe(entrada)) ? garantirSegurancaNoPlano(dados) : dados;
  const avisos = avisosDoPlano(materiaDe(entrada), plano, visao);
  if (avisos.length) plano.avisos = avisos; // aparecem no topo do plano: o professor confere antes de usar
  return { plano, provedor };
}

/** Mantém só códigos que existem na lista oficial, com o texto oficial da habilidade. */
export function conferirBncc(habilidades, lista, maximo = 3) {
  const porCodigo = new Map(lista.map((h) => [h.codigo, h]));
  const vistos = new Set();
  return (Array.isArray(habilidades) ? habilidades : [])
    .map((h) => String(h?.codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, ''))
    .filter((c) => porCodigo.has(c) && !vistos.has(c) && vistos.add(c))
    .slice(0, maximo)
    .map((c) => {
      const h = porCodigo.get(c);
      return { codigo: c, descricao: h.texto || h.resumo, ...(h.competencia ? { competencia: h.competencia } : {}), ...(h.componente ? { componente: h.componente } : {}) };
    });
}

// ---------- slides: para cada parte, material → formatação ----------

export function validarSecao(secao) {
  if (!IDS_SECOES.includes(secao)) throw new ErroEntrada('Parte da aula inválida.');
  return secao;
}

export async function gerarMaterial(llm, entrada, plano, visao, secao) {
  validarSecao(secao);
  const { dados, provedor } = await llm.gerarJSON({
    ...promptMaterial(entrada, plano, visao, secao),
    tarefa: 'material',
    temperatura: 0.5,
    perfil: perfilDaSecao(entrada, secao),
  });
  return { material: dados, provedor };
}

export async function formatarSlides(llm, entrada, secao, material) {
  validarSecao(secao);
  const { dados, provedor } = await llm.gerarJSON({
    ...promptFormatar(entrada, secao, material),
    tarefa: 'formatar',
    temperatura: 0.3,
    perfil: 'texto',
  });
  let slides = normalizarSlidesDaSecao(secao, dados.slides);
  if (slides.length === 0) throw new Error('Nenhum slide gerado para esta parte.');
  if (NATUREZA.includes(materiaDe(entrada))) slides = garantirSegurancaNosSlides(slides);
  if (['historia', 'geografia', 'arte', 'filosofia', 'sociologia'].includes(materiaDe(entrada))) slides = marcarDatasNosSlides(slides);
  if (materiaDe(entrada) === 'quimica') slides = marcarEquacoesNosSlides(slides);
  return { slides, provedor };
}

/**
 * Revisão de fatos e anacronismos dos slides prontos: 2º modelo (outro provedor) + checagem por código.
 * Marca `slide.revisao` no próprio deck e devolve { total, provedor }.
 */
export async function revisarSlides(llm, entrada, deck, plano) {
  const contextoDaAula = `${entrada.assunto} ${plano?.titulo || ''}`;
  let achados = [];
  let provedor = 'código';
  try {
    const r = await llm.gerarJSON({ ...promptRevisaoFactual(entrada, deck.slides || []), tarefa: 'revisao-factual', perfil: 'texto', comecarPor: 1, temperatura: 0 });
    achados = validarRevisaoFactual(r.dados, (deck.slides || []).length);
    provedor = r.provedor;
  } catch (erro) {
    // a revisão é uma ajuda: sem ela, os slides continuam válidos (fica só a checagem por código)
    console.warn('[slides] revisão factual indisponível:', erro.message);
  }
  const total = marcarRevisaoNosSlides(deck, { achados, contexto: contextoDaAula, materia: materiaDe(entrada) });
  return { total, provedor };
}

// ---------- prova: objetivas → discursivas → conferência ----------
// Cada passo é uma chamada pequena; o front chama um por vez e mostra o progresso.

export async function gerarQuestoes(llm, entrada, plano, visao, tipo) {
  if (!['multipla', 'discursiva'].includes(tipo)) throw new ErroEntrada('Tipo de questão inválido.');
  const { dados, provedor } = await llm.gerarJSON({ ...promptQuestoes(entrada, plano, visao, tipo), tarefa: `prova-${tipo}`, perfil: perfilDaMateria(entrada) });
  // habilidade avaliada por questão (para o painel por habilidade): só códigos do próprio plano
  const codigos = (plano?.habilidades_bncc || []).map((h) => h.codigo);
  const questoes = (Array.isArray(dados.questoes) ? dados.questoes : []).filter((q) => q && q.enunciado).map((q) => {
    const codigo = String(q.habilidade || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const { habilidade, ...resto } = q;
    return codigos.includes(codigo) ? { ...resto, habilidade: codigo } : resto;
  });
  return { questoes, provedor };
}

/** Junta as questões em uma prova numerada (código, sem IA). */
export function montarProva(questoes, plano, entrada) {
  if (!questoes.length) throw new Error('Prova gerada sem questões.');
  const lista = questoes.map((q, i) => {
    const alternativas = Array.isArray(q.alternativas) ? q.alternativas : [];
    return { ...q, numero: i + 1, alternativas, tipo: alternativas.length ? 'multipla' : 'discursiva' };
  });
  return {
    titulo: `Avaliação: ${plano?.titulo || entrada.assunto}`,
    instrucoes: materiaDe(entrada) === MATERIA_PADRAO
      ? 'Leia com atenção. Nas questões discursivas, mostre os cálculos.'
      : materiaDe(entrada) === 'redacao'
        ? 'Leia com atenção. Na proposta de redação, escreva um texto dissertativo-argumentativo de 8 a 30 linhas, em folha própria.'
        : 'Leia com atenção. Nas questões discursivas, justifique a resposta com suas palavras.',
    questoes: lista,
  };
}

/**
 * Confere o gabarito: outro pedido (de preferência em outro provedor) resolve
 * as questões sem ver as respostas. Devolve as questões com o resultado.
 */
/**
 * @param {object} [opcoes]
 * @param {(pares: Array<{a: string, b: string}>) => Promise<Array<boolean|null>>} [opcoes.compararSimbolico]
 *        comparação exata (SymPy no servidor); null = não soube, aí a IA compara
 */
export async function conferirProva(llm, questoes, opcoes = {}) {
  const copia = structuredClone(questoes);
  try {
    const verificacao = await verificarGabarito(llm, copia, opcoes);
    return { questoes: copia, verificacao };
  } catch (erro) {
    console.warn('[prova] verificação não concluída:', erro.message);
    return { questoes: copia, verificacao: { concluida: false, motivo: erro.message } };
  }
}

/** Prova completa em sequência (usada nos testes e em scripts). */
export async function gerarProva(llm, entrada, plano, visao) {
  const objetivas = await gerarQuestoes(llm, entrada, plano, visao, 'multipla');
  const discursivas = await gerarQuestoes(llm, entrada, plano, visao, 'discursiva');
  const prova = montarProva([...objetivas.questoes, ...discursivas.questoes], plano, entrada);
  const { questoes, verificacao } = await conferirProva(llm, prova.questoes, { entrada });
  return { prova: { ...prova, questoes }, verificacao, provedor: objetivas.provedor };
}

async function verificarGabarito(llm, todas, { compararSimbolico, entrada } = {}) {
  // Redação: a proposta é corrigida pela rubrica do ENEM (por código), não por uma segunda resolução
  if (materiaDe(entrada) === 'redacao') prepararRedacao(todas);
  const questoes = todas.filter((q) => !q.proposta);
  if (!questoes.length) return { concluida: true, provedor: 'rubrica', revisar: [], metodo: 'rubrica', validador: nomeDoValidador('redacao') };
  const { dados, provedor } = await llm.gerarJSON({
    ...promptResolver(questoes, entrada),
    tarefa: 'resolver',
    perfil: perfilDaMateria(entrada),
    comecarPor: 1,
    temperatura: 0.1,
  });
  const respostas = new Map((dados.respostas || []).map((r) => [Number(r.numero), String(r.resposta ?? '')]));

  const discursivas = [];
  for (const q of questoes) {
    const doVerificador = respostas.get(q.numero);
    q.verificacao = { resposta_verificador: doVerificador ?? null, confere: null, metodo: doVerificador == null ? 'pendente' : 'ia' };
    if (doVerificador == null) continue;

    if (q.tipo === 'multipla') {
      q.verificacao.confere = letra(doVerificador) === letra(q.resposta);
    } else if (normalizar(doVerificador) === normalizar(q.resposta)) {
      q.verificacao.confere = true;
    } else {
      discursivas.push({ numero: q.numero, resposta_a: String(q.resposta), resposta_b: doVerificador });
    }
  }

  // 1º: comparação exata. Ciências: grandezas com unidade (36 km/h = 10 m/s). Matemática: SymPy.
  let metodo = 'ia';
  const materia = materiaDe(entrada);
  if (NATUREZA.includes(materia) && materiaPorId(materia).exatas) {
    for (const d of discursivas) {
      const veredito = compararGrandezas(d.resposta_a, d.resposta_b);
      if (typeof veredito === 'boolean') {
        Object.assign(questoes.find((x) => x.numero === d.numero).verificacao, { confere: veredito, metodo: 'unidades' });
        d.resolvida = true;
        metodo = 'unidades+ia';
      }
    }
  }
  const restantes = discursivas.filter((d) => !d.resolvida);
  if (restantes.length && compararSimbolico && ['matematica', 'fisica', 'quimica'].includes(materia)) {
    try {
      const veredictos = await compararSimbolico(restantes.map((d) => ({ a: d.resposta_a, b: d.resposta_b })));
      let resolvidas = 0;
      restantes.forEach((d, i) => {
        if (typeof veredictos?.[i] === 'boolean') {
          Object.assign(questoes.find((x) => x.numero === d.numero).verificacao, { confere: veredictos[i], metodo: 'sympy' });
          d.resolvida = true;
          resolvidas += 1;
        }
      });
      if (resolvidas) metodo = 'sympy+ia';
    } catch (erro) {
      console.warn('[prova] comparação simbólica indisponível:', erro.message);
    }
  }
  const pendentes = discursivas.filter((d) => !d.resolvida).map(({ resolvida, ...d }) => d);

  if (pendentes.length) {
    const { dados: comp } = await llm.gerarJSON({
      ...promptComparar(pendentes, entrada),
      tarefa: 'comparar',
      perfil: perfilDaMateria(entrada),
      temperatura: 0,
    });
    for (const c of comp.comparacoes || []) {
      const q = questoes.find((x) => x.numero === Number(c.numero));
      if (q && pendentes.some((d) => d.numero === q.numero)) q.verificacao.confere = c.equivalentes === true;
    }
  }

  // validador próprio da matéria (estrutura, unidades, texto-base...): alerta = questão em "revisar"
  if (materia !== MATERIA_PADRAO) validarQuestoesDaMateria(materia, todas);

  const revisar = todas.filter((q) => q.verificacao.confere !== true).map((q) => q.numero);
  return { concluida: true, provedor, revisar, metodo, validador: materia === MATERIA_PADRAO ? 'SymPy' : nomeDoValidador(materia) };
}

function letra(texto) {
  const m = String(texto).trim().toUpperCase().match(/^\(?([A-E])\b/);
  return m ? m[1] : String(texto).trim().toUpperCase();
}

function normalizar(texto) {
  return String(texto)
    .toLowerCase()
    .replace(/\$/g, '')
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/^[a-z](\([a-z]\))?=/, '');
}

// ---------- aula interativa: texto por parte → visualizações → jogos ----------

export async function gerarArtigoSecao(llm, entrada, plano, secao, material, slides) {
  validarSecao(secao);
  const { dados, provedor } = await llm.gerarJSON({
    ...promptArtigo(entrada, plano, secao, material, slides),
    tarefa: 'artigo',
    temperatura: 0.5,
    perfil: perfilDaSecao(entrada, secao),
  });
  const artigo = validarArtigoSecao(secao, dados);
  if (!artigo.paragrafos.length && !artigo.exemplos.length && !artigo.exercicios.length) {
    throw new Error('Texto vazio para esta parte.');
  }
  return { artigo, provedor };
}

export async function gerarVisualizacoes(llm, entrada, plano, visao) {
  const { dados, provedor } = await llm.gerarJSON({
    ...promptVisualizacoes(entrada, plano, visao),
    tarefa: 'visualizacoes',
    temperatura: 0.3,
    perfil: perfilDaMateria(entrada),
  });
  return { visualizacoes: validarVisualizacoes(dados.visualizacoes), provedor };
}

export async function gerarJogos(llm, entrada, plano, visao) {
  const { dados, provedor } = await llm.gerarJSON({
    ...promptJogos(entrada, plano, visao),
    tarefa: 'jogos',
    temperatura: 0.4,
    perfil: perfilDaMateria(entrada),
  });
  const jogos = validarJogos(dados);
  if (materiaDe(entrada) !== MATERIA_PADRAO && !materiaPorId(materiaDe(entrada)).exatas) jogos.desafios = []; // desafios numéricos só em matérias de contas
  if (!jogos.quiz.length && !jogos.verdadeiro_falso.length && !jogos.desafios.length) throw new Error('Nenhuma atividade gerada.');
  return { jogos, provedor };
}

// ---------- bimestre ----------

export async function gerarSequencia(llm, { serie, materia = MATERIA_PADRAO, bimestre, conteudos, quantidade }) {
  const { dados, provedor } = await llm.gerarJSON({
    ...promptSequencia({ serie, materia, bimestre, conteudos, quantidade }),
    tarefa: 'sequencia',
    temperatura: 0.4,
    perfil: 'texto',
  });
  const texto = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
  const itens = (Array.isArray(dados.itens) ? dados.itens : [])
    .map((i) => ({ assunto: texto(i?.assunto, 150), objetivo: texto(i?.objetivo, 300), observacoes: texto(i?.observacoes, 600) }))
    .filter((i) => i.assunto)
    .slice(0, 20)
    .map((i, k) => ({ ordem: k + 1, ...i, aula_id: null }));
  if (!itens.length) throw new Error('A sequência veio vazia.');
  return { titulo: texto(dados.titulo, 120) || 'Sequência didática', itens, provedor };
}

/**
 * Planejamento detalhado do bimestre: só códigos BNCC da lista oficial, listas limpas e com tamanho limitado.
 * `bncc` é a lista oficial da matéria na série; a IA recebe só as que mais combinam com os conteúdos.
 */
export async function gerarPlanejamento(llm, { serie, materia = MATERIA_PADRAO, bimestre, conteudos, itens, preferidas = [] }, bncc = habilidadesDe({ materia, serie })) {
  // habilidades que o planejamento anual previu para o bimestre vêm primeiro na lista da IA
  const primeiro = bncc.filter((h) => preferidas.includes(h.codigo));
  const candidatas = [...primeiro, ...relevantes(bncc.filter((h) => !preferidas.includes(h.codigo)), `${conteudos} ${(itens || []).map((i) => i.assunto).join(' ')}`, 30 - primeiro.length)];
  const { dados, provedor } = await llm.gerarJSON({
    ...promptPlanejamento({ serie, materia, bimestre, conteudos, itens, bncc: candidatas }),
    tarefa: 'planejamento',
    temperatura: 0.3,
    perfil: 'texto',
  });
  return { planejamento: validarPlanejamento(dados, bncc), provedor };
}

/** Planejamento anual (4 bimestres). A IA vê até 80 habilidades da série; a conferência usa a lista oficial toda. */
export async function gerarPlanejamentoAnual(llm, { serie, materia = MATERIA_PADRAO, conteudos }, bncc = habilidadesDe({ materia, serie })) {
  const candidatas = bncc.length > 80 ? relevantes(bncc, conteudos, 80) : bncc;
  const { dados, provedor } = await llm.gerarJSON({
    ...promptPlanejamentoAnual({ serie, materia, conteudos, bncc: candidatas }),
    tarefa: 'planejamento-anual',
    temperatura: 0.3,
    perfil: 'texto',
  });
  return { planejamento: validarPlanejamentoAnual(dados, bncc), provedor };
}

/**
 * Confere o planejamento anual: 4 bimestres com conteúdos e objetivos, habilidades só da lista oficial
 * (sem repetir entre bimestres), competências e cobertura da BNCC da série calculadas por código.
 */
export function validarPlanejamentoAnual(dados, bncc) {
  const recebidos = Array.isArray(dados?.bimestres) ? dados.bimestres : [];
  const usadas = new Set();
  const bimestres = [1, 2, 3, 4].map((n, i) => {
    const b = recebidos.find((x) => Number(x?.bimestre) === n) || recebidos[i] || {};
    const parcial = validarPlanejamento({ ...b, ementa: '', competencias_gerais: [], avaliacao: [] }, bncc, { permitirVazio: true });
    const habilidades = parcial.habilidades.filter((h) => !usadas.has(h.codigo) && usadas.add(h.codigo));
    return { bimestre: n, habilidades, objetivos: parcial.objetivos.slice(0, 8), conteudos: parcial.conteudos.slice(0, 4) };
  });
  const faltam = bimestres.filter((b) => !b.conteudos.length || !b.objetivos.length).map((b) => `${b.bimestre}º`);
  if (faltam.length) throw new Error(`O planejamento anual veio sem conteúdos ou objetivos no ${faltam.join(', ')} bimestre.`);
  // ementa, competências e avaliação: as mesmas regras do bimestral, com as habilidades do ano inteiro
  const geral = validarPlanejamento({ ...dados, habilidades: bimestres.flatMap((b) => b.habilidades), objetivos: ['-'], conteudos: [{ tema: '-' }] }, bncc, { maximo: 24 });
  const { objetivos, conteudos, habilidades, ...resto } = geral;
  return { ...resto, bimestres, cobertura: { usadas: usadas.size, total: bncc.length } };
}

export function validarPlanejamento(dados, bncc, { permitirVazio = false, maximo = 10 } = {}) {
  const texto = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
  const lista = (v, n, max) => (Array.isArray(v) ? v : []).map((x) => texto(x, n)).filter(Boolean).slice(0, max);
  const habilidades = conferirBncc(dados?.habilidades, bncc, permitirVazio ? 6 : maximo);
  const conteudos = (Array.isArray(dados?.conteudos) ? dados.conteudos : [])
    .map((c) => ({ tema: texto(c?.tema, 120), topicos: lista(c?.topicos, 160, 12) }))
    .filter((c) => c.tema)
    .slice(0, 8);
  const competenciasGerais = [...new Set((Array.isArray(dados?.competencias_gerais) ? dados.competencias_gerais : [])
    .map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 10))].sort((a, b) => a - b);
  // competências específicas: só as áreas do Ensino Médio numeram as habilidades por competência
  // (área = componente da 1ª habilidade com competência; listas antigas sem componente eram de Matemática)
  const comCompetencia = habilidades.filter((h) => h.competencia);
  const area = comCompetencia.length ? (comCompetencia[0].componente || 'MAT') : null;
  const numeros = [...new Set(comCompetencia.filter((h) => (h.componente || 'MAT') === area).map((h) => h.competencia))].sort((a, b) => a - b);
  const planejamento = {
    ementa: texto(dados?.ementa, 600),
    habilidades,
    competencias_especificas: numeros,
    ...(area ? {
      area_competencias: area,
      competencias_especificas_texto: Object.fromEntries(numeros.map((n) => [n, competenciaEspecifica(area, n)]).filter(([, t]) => t)),
    } : {}),
    objetivos: lista(dados?.objetivos, 300, 15),
    conteudos,
    competencias_gerais: competenciasGerais,
    avaliacao: lista(dados?.avaliacao, 300, 6),
    recuperacao: texto(dados?.recuperacao, 400),
  };
  if (!permitirVazio && (!planejamento.objetivos.length || !planejamento.conteudos.length)) throw new Error('O planejamento veio sem objetivos ou conteúdos.');
  return planejamento;
}

// ---------- regerar só uma parte ----------

export async function regerarSlide(llm, entrada, slide, material, pedido) {
  if (!['conteudo', 'exemplo', 'exercicio'].includes(slide?.tipo)) throw new ErroEntrada('Este slide não pode ser regerado.');
  const { dados, provedor } = await llm.gerarJSON({
    ...promptRegerarSlide(entrada, slide, material, pedido),
    tarefa: 'regerar-slide',
    temperatura: 0.7,
    perfil: slide.tipo === 'conteudo' ? 'texto' : perfilDaMateria(entrada),
  });
  let [novo] = normalizarSlidesDaSecao(slide.secao, [{ ...dados.slide, tipo: slide.tipo }]);
  if (!novo) throw new Error('A IA não devolveu um slide válido.');
  if (NATUREZA.includes(materiaDe(entrada))) [novo] = garantirSegurancaNosSlides([novo]);
  if (slide.imagem && novo.tipo === 'conteudo') novo.imagem = slide.imagem; // refazer o texto não tira a imagem escolhida
  return { slide: novo, provedor };
}

export async function regerarQuestao(llm, entrada, questao, pedido) {
  const { dados, provedor } = await llm.gerarJSON({
    ...promptRegerarQuestao(entrada, questao, pedido),
    tarefa: 'regerar-questao',
    temperatura: 0.7,
    perfil: perfilDaMateria(entrada),
  });
  const q = dados.questao;
  if (!q?.enunciado) throw new Error('A IA não devolveu uma questão válida.');
  const alternativas = Array.isArray(q.alternativas) ? q.alternativas.map(String).slice(0, 5) : [];
  if (questao.tipo === 'multipla' && alternativas.length < 2) throw new Error('Questão sem alternativas.');
  return {
    questao: {
      ...questao,
      enunciado: String(q.enunciado),
      nivel: q.nivel || questao.nivel,
      alternativas: questao.tipo === 'multipla' ? alternativas : [],
      resposta: String(q.resposta ?? ''),
      resolucao: Array.isArray(q.resolucao) ? q.resolucao.map(String) : [],
      verificacao: undefined,
    },
    provedor,
  };
}

// ---------- correção de discursivas e redações ----------

/**
 * Sugere notas para um lote de respostas da mesma questão (redação: uma por vez). O nome do aluno NÃO vai para a IA.
 * @param {{ nome: string, texto: string }[]} respostas
 * @returns {{ corrigidas: object[], provedor: string }}
 */
export async function sugerirCorrecao(llm, entrada, questao, respostas, { segunda = false } = {}) {
  const materia = materiaDe(entrada);
  const pronta = (r, sugestao) => ({ nome: r.nome, texto: r.texto, sugestao, nota_final: null, revisada: false });
  if (questao.proposta) {
    const corrigidas = [];
    let provedor = '';
    for (const r of respostas) {
      const pedido = { ...promptCorrigirRedacao(entrada, questao, RUBRICA_ENEM, NOTAS_ENEM, r.texto), tarefa: 'corrigir-redacao', perfil: 'texto', temperatura: 0 };
      const um = await llm.gerarJSON(pedido);
      provedor = um.provedor;
      let outra = null;
      let falhou = false;
      if (segunda) {
        try {
          outra = (await llm.gerarJSON({ ...pedido, usuario: `${pedido.usuario}\n\n(Segunda opinião independente.)`, comecarPor: 1 })).dados;
        } catch { falhou = true; }
      }
      const sugestao = validarSugestaoRedacao(um.dados, r, outra);
      if (falhou) Object.assign(sugestao, { situacao: 'revisar', alertas: [...sugestao.alertas, 'A segunda opinião não respondeu: há só uma avaliação.'] });
      corrigidas.push(pronta(r, sugestao));
    }
    return { corrigidas, provedor };
  }
  const { dados, provedor } = await llm.gerarJSON({
    ...promptCorrigirDiscursivas(entrada, questao, criteriosDaQuestao(materia), respostas.map((r, i) => ({ id: `r${i + 1}`, texto: r.texto }))),
    tarefa: 'corrigir-discursivas', perfil: perfilDaMateria(entrada), temperatura: 0,
  });
  const porId = new Map((Array.isArray(dados.correcoes) ? dados.correcoes : []).map((c) => [String(c?.id), c]));
  return { corrigidas: respostas.map((r, i) => pronta(r, validarSugestaoDiscursiva(porId.get(`r${i + 1}`), { texto: r.texto, questao, materia }))), provedor };
}
