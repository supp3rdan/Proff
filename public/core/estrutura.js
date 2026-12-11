// Estrutura padrão de toda aula do Proff.
// A IA escreve o conteúdo de cada parte; a ordem, os divisores de seção e as
// correções são feitos aqui, por código, sempre do mesmo jeito.

import { rotuloSerie, nomeMateria, etapaDaSerie, MATERIA_PADRAO } from './catalogo.js?v=__VERSAO__';

export const SECOES = [
  {
    id: 'introducao',
    numero: 1,
    titulo: 'Introdução',
    subtitulo: 'Para começar: onde esse assunto aparece?',
    etapa: 'Introdução ao assunto',
    instrucoes:
      'Desperte a curiosidade: uma situação do cotidiano ou pergunta provocadora, um pouco de história ou curiosidade sobre o tema, e onde ele aparece na vida real. Ainda sem fórmulas.',
  },
  {
    id: 'teoria',
    numero: 2,
    titulo: 'Entendendo a ideia',
    subtitulo: 'A teoria em palavras simples, antes das fórmulas',
    etapa: 'Explanação teórica',
    instrucoes:
      'Explique os conceitos de forma didática e simples: definições em linguagem do dia a dia, analogias, intuição visual e vocabulário novo explicado. NÃO use fórmulas nesta parte (no máximo números simples). Use o campo "destaque" para a ideia-chave do slide.',
  },
  {
    id: 'formulas',
    numero: 3,
    titulo: 'Fórmulas',
    subtitulo: 'Escrevendo a ideia em linguagem matemática',
    etapa: 'Fórmulas e propriedades',
    instrucoes:
      'Agora sim apresente as fórmulas, ligando cada uma à ideia explicada na teoria. Coloque a fórmula no campo "formula" e use os tópicos para explicar o significado de cada letra/termo e quando usar.',
  },
  {
    id: 'aplicacoes',
    numero: 4,
    titulo: 'Aplicações',
    subtitulo: 'Usando o que aprendemos',
    etapa: 'Aplicações e exemplos resolvidos',
    instrucoes:
      'Exemplos resolvidos passo a passo (tipo "exemplo"), começando por um direto e indo para um contextualizado em situação real.',
  },
  {
    id: 'pratica',
    numero: 5,
    titulo: 'Hora de praticar',
    subtitulo: 'Exercícios para a turma',
    etapa: 'Prática',
    instrucoes: 'Exercícios para a turma resolver (tipo "exercicio"), do mais fácil para o mais desafiador, com a resposta.',
  },
];

export const FECHAMENTO = { id: 'fechamento', etapa: 'Fechamento' };

// Matérias que não são de fórmulas ficam sem a parte "Fórmulas" e ajustam o título, as instruções e o
// formato do material de cada parte (campos `material`, `slides` e `artigo` entram nos prompts).
const AJUSTES_DA_MATERIA = {
  lingua_portuguesa: {
    semFormulas: true,
    secoes: {
      introducao: {
        titulo: 'Leitura do texto', subtitulo: 'Primeiro o texto, depois a língua', etapa: 'Leitura do texto-base',
        instrucoes: 'Apresente o texto-base do gênero estudado (criado para a aula e identificado como tal, ou de autor real com autor e obra) e uma pergunta de pré-leitura. Texto curto, adequado à série.',
        material: '"conteudo": o texto-base inteiro, em parágrafos curtos (até 12 linhas), e 1 pergunta de pré-leitura. Se o texto foi criado para a aula, a primeira frase de "conteudo" é "Texto criado para esta aula."; se é de autor real, acrescente "Fonte: autor, obra" só se tiver certeza.',
        slides: 'slides do tipo "conteudo": o texto-base dividido em slides curtos (topicos = trechos do texto) e um slide de pré-leitura. Sem fórmulas.',
        artigo: '"paragrafos": o texto-base (identificado como criado para a aula ou com autor e obra) e 1 parágrafo de pré-leitura. "caixas": 1 caixa "curiosidade" sobre o gênero.',
      },
      teoria: {
        titulo: 'Compreensão e interpretação', subtitulo: 'O que o texto diz, mostra e sugere', etapa: 'Compreensão e interpretação',
        instrucoes: 'Perguntas de localização de informação, inferência e apreciação crítica, cada uma com a resposta esperada; ensine a voltar ao texto para justificar a resposta.',
        material: '"conteudo": 5 a 8 itens, cada um com uma pergunta sobre o texto (localização, inferência, opinião) e a resposta esperada. "ideias_chave": 2 a 3 frases sobre o gênero e a finalidade do texto.',
        slides: 'slides do tipo "conteudo" (titulo, topicos = pergunta e resposta esperada, destaque = a ideia-chave). Sem fórmulas.',
        artigo: '"paragrafos": 3 a 5 parágrafos que ensinam a interpretar o texto, com exemplos tirados do texto-base. SEM fórmulas. "caixas": 1 "definicao" (o gênero) e 1 "dica".',
      },
      aplicacoes: {
        titulo: 'Análise linguística', subtitulo: 'Como a língua produz sentido no texto', etapa: 'Análise linguística',
        instrucoes: 'O fenômeno da língua observado no próprio texto: análises passo a passo (tipo "exemplo"), mostrando o efeito de sentido.',
        material: '"exemplos": 2 ou 3 análises { "enunciado" (trecho do texto e a pergunta), "passos" (observação, regra, efeito de sentido), "resposta" }.',
        slides: 'slides do tipo "exemplo" (titulo, enunciado = trecho e pergunta, passos, resposta), um por análise.',
        artigo: '"paragrafos": 1 parágrafo de introdução. "exemplos": 2 a 3 análises com passos curtos. "caixas": 1 "atencao" sobre um erro comum.',
      },
      pratica: {
        titulo: 'Produção', subtitulo: 'Agora é com você', etapa: 'Produção',
        instrucoes: 'Atividades de uso da língua e uma proposta de produção oral ou escrita, com critérios de avaliação.',
        material: '"exercicios": 2 ou 3 atividades { "enunciado", "resposta" (resposta esperada ou critérios de avaliação) }, a última sendo uma proposta de produção.',
        slides: 'slides do tipo "exercicio" (titulo, enunciado, resposta = resposta esperada ou critérios), um por atividade.',
        artigo: '"paragrafos": 1 parágrafo curto. "exercicios": 3 a 4 atividades com resposta esperada e uma dica.',
      },
    },
  },
  ciencias: {
    semFormulas: true,
    secoes: {
      introducao: { titulo: 'Problematização', subtitulo: 'Um fenômeno do dia a dia para investigar', etapa: 'Problematização' },
      teoria: {
        titulo: 'Explanação dos conceitos', subtitulo: 'O modelo científico em palavras simples', etapa: 'Explanação dos conceitos',
        instrucoes: 'Conceitos e modelos científicos em linguagem clara, com analogias; toda grandeza vem com a sua unidade (Sistema Internacional). Use o campo "destaque" para a ideia-chave do slide.',
      },
      aplicacoes: {
        titulo: 'Experimento ou demonstração', subtitulo: 'Vamos observar na prática', etapa: 'Experimento ou demonstração',
        instrucoes: 'Atividade prática com materiais simples, seguros e baratos, em passos numerados, com o que observar e a explicação científica. Todo risco (calor, objeto cortante, produto químico, eletricidade) vem com aviso de segurança e a orientação de que o professor faça a parte arriscada.',
        material: '"exemplos": 1 ou 2 atividades práticas { "enunciado" (pergunta investigativa e materiais), "passos" (um passo por item; se houver risco, o primeiro passo é o aviso de segurança), "resposta" (o que se observa e a explicação científica) }.',
        slides: 'slides do tipo "exemplo" (titulo, enunciado = pergunta e materiais, passos, resposta = o que observar e por quê), um por atividade.',
        artigo: '"paragrafos": 1 parágrafo de introdução. "exemplos": 1 a 2 experimentos com passos curtos e o que observar. "caixas": 1 "atencao" com o cuidado de segurança.',
      },
      pratica: {
        titulo: 'Aplicações e exercícios', subtitulo: 'Usando o que aprendemos', etapa: 'Aplicações e exercícios',
        instrucoes: 'Situações-problema e exercícios (tipo "exercicio"), do mais fácil ao mais desafiador, com a resposta e as unidades conferidas.',
      },
    },
  },
};

/**
 * Partes da aula da matéria, já numeradas. Matemática (e as matérias sem ajuste) usa as 5 partes padrão.
 */
export function secoesDaMateria(materia) {
  const ajuste = AJUSTES_DA_MATERIA[materia];
  if (!ajuste) return SECOES;
  return SECOES
    .filter((s) => !(ajuste.semFormulas && s.id === 'formulas'))
    .map((s, i) => ({ ...s, ...(ajuste.secoes?.[s.id] || {}), numero: i + 1 }));
}

/** Parte da aula pelo id, com os ajustes da matéria. */
export const secaoDaMateria = (materia, id) => secoesDaMateria(materia).find((s) => s.id === id);


const ORDEM = ['abertura', ...SECOES.map((s) => s.id), FECHAMENTO.id];
const QUANTIDADE = { introducao: '1 a 2', teoria: '2 a 4', formulas: '1 a 3', aplicacoes: '2 a 3', pratica: '2' };

/** Texto do roteiro usado nos prompts (plano e slides). */
export function roteiroParaPrompt() {
  return SECOES.map(
    (s) => `${s.numero}. ${s.etapa} (secao "${s.id}", ${QUANTIDADE[s.id]} slides): ${s.instrucoes}`
  ).join('\n');
}

/** Nomes das etapas do plano, na ordem. */
export const ETAPAS_DO_PLANO = [...SECOES.map((s) => s.etapa), FECHAMENTO.etapa];

/** Descobre a seção de um slide quando a IA não informou ou informou errado. */
function secaoDoSlide(s, ids = SECOES.map((x) => x.id)) {
  const id = secaoDoSlideBruta(s);
  return ids.includes(id) || id === 'abertura' || id === FECHAMENTO.id ? id : 'teoria'; // matéria sem "Fórmulas"
}

function secaoDoSlideBruta(s) {
  if (s.tipo === 'capa') return 'abertura';
  if (s.tipo === 'resumo') return FECHAMENTO.id;
  if (ORDEM.includes(s.secao) && s.secao !== 'abertura' && s.secao !== FECHAMENTO.id) {
    // exemplo e exercício têm lugar certo, mesmo que a IA erre a seção
    if (s.tipo === 'exercicio') return 'pratica';
    if (s.tipo === 'exemplo' && (s.secao === 'introducao' || s.secao === 'teoria')) return 'aplicacoes';
    return s.secao;
  }
  if (s.tipo === 'exemplo') return 'aplicacoes';
  if (s.tipo === 'exercicio') return 'pratica';
  if (s.formula) return 'formulas';
  return 'teoria';
}

/**
 * Organiza a aula no padrão: capa, Introdução, Teoria, Fórmulas, Aplicações,
 * Prática e Resumo, com um slide divisor no início de cada parte.
 * Mantém a ordem original dentro de cada parte.
 */
export function organizarAula(deck, secoes = SECOES) {
  const ids = secoes.map((x) => x.id);
  const ordem = ['abertura', ...ids, FECHAMENTO.id];
  const originais = (deck?.slides || []).filter((s) => s && s.tipo !== 'secao');
  const comSecao = originais.map((s, i) => ({ ...s, secao: secaoDoSlide(s, ids), _i: i }));

  if (!comSecao.some((s) => s.tipo === 'capa')) {
    comSecao.unshift({ tipo: 'capa', titulo: deck?.titulo || 'Aula', secao: 'abertura', _i: -1 });
  }

  comSecao.sort((a, b) => ordem.indexOf(a.secao) - ordem.indexOf(b.secao) || a._i - b._i);

  const slides = [];
  let anterior = null;
  for (const { _i, ...s } of comSecao) {
    const secao = secoes.find((x) => x.id === s.secao);
    if (secao && s.secao !== anterior) {
      slides.push({ tipo: 'secao', secao: secao.id, numero: secao.numero, titulo: secao.titulo, subtitulo: secao.subtitulo });
    }
    slides.push(secao ? { ...s, secaoTitulo: secao.titulo } : s);
    anterior = s.secao;
  }
  return { ...deck, slides };
}

const TIPO_PERMITIDO = {
  introducao: ['conteudo'],
  teoria: ['conteudo'],
  formulas: ['conteudo'],
  aplicacoes: ['exemplo', 'conteudo'],
  pratica: ['exercicio'],
};

/** Limpa os slides de uma parte vindos da IA (tipo, campos e seção). */
export function normalizarSlidesDaSecao(secaoId, slides) {
  return (Array.isArray(slides) ? slides : [])
    .filter((s) => s && typeof s === 'object' && s.titulo)
    .map((s) => {
      const tipo = TIPO_PERMITIDO[secaoId].includes(s.tipo) ? s.tipo : TIPO_PERMITIDO[secaoId][0];
      const limpo = { ...s, tipo, secao: secaoId };
      if (Array.isArray(limpo.topicos)) limpo.topicos = limpo.topicos.slice(0, 4);
      if (secaoId === 'introducao' || secaoId === 'teoria') delete limpo.formula; // teoria sem fórmulas
      if (tipo === 'exercicio' && !limpo.enunciado) limpo.enunciado = (limpo.topicos || []).join(' ');
      return limpo;
    });
}

/**
 * Resumo montado por código (sem chamar a IA): as fórmulas principais e as
 * ideias-chave da teoria; se faltar, os objetivos do plano.
 */
export function resumoAutomatico(secoes, plano) {
  const formulas = (secoes.formulas || []).filter((s) => s.formula).map((s) => `$${s.formula}$`);
  const ideias = [...(secoes.teoria || []), ...(secoes.introducao || [])].map((s) => s.destaque).filter(Boolean);
  let topicos = [...formulas.slice(0, 2), ...ideias].slice(0, 4);
  if (topicos.length < 2) topicos = [...topicos, ...(plano?.objetivos || [])].slice(0, 4);
  return { tipo: 'resumo', titulo: 'Resumo', topicos, notas: plano?.tarefa_casa ? `Tarefa de casa: ${plano.tarefa_casa}` : '' };
}

/**
 * Junta as partes geradas em uma apresentação completa:
 * capa (código) + partes (IA) + resumo (código), com divisores e ordem padrão.
 * @param {object} secoes  { introducao: [slides], teoria: [...], ... }
 */
export function montarApresentacao(plano, secoes, entrada) {
  const capa = {
    tipo: 'capa',
    titulo: plano?.titulo || entrada.assunto,
    rotulo: nomeMateria(entrada.materia || MATERIA_PADRAO, etapaDaSerie(entrada.serie)),
    subtitulo: rotuloSerie(entrada.serie, { longo: true }),
    notas: (plano?.objetivos || []).length ? `Objetivos: ${plano.objetivos.join('; ')}` : '',
  };
  const partes = secoesDaMateria(entrada.materia || MATERIA_PADRAO);
  const meio = partes.flatMap((s) => secoes[s.id] || []);
  return organizarAula({ titulo: capa.titulo, slides: [capa, ...meio, resumoAutomatico(secoes, plano)] }, partes);
}
