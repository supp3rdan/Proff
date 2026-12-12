// Prompt-base de cada matéria: regras próprias, roteiro do plano de aula e campos extras da
// visão geral. Cada matéria tem a sua base (nada de usar o prompt de Matemática nas outras).
// Usado por prompts.js (servidor).

import { ETAPAS_DO_PLANO, roteiroParaPrompt } from './estrutura.js?v=__VERSAO__';
import { MATERIA_PADRAO } from './catalogo.js?v=__VERSAO__';

const FECHAMENTO = { nome: 'Fechamento', instrucoes: 'Síntese das ideias principais com a turma e tarefa.' };

const CIENCIAS = {
  regras: [
    'Use unidades do Sistema Internacional e confira grandezas, unidades e contas.',
    'Experimentos só com materiais simples, seguros e baratos, sempre com aviso de risco quando houver (calor, objetos cortantes, produtos químicos, eletricidade) e a orientação de que o professor faça a parte arriscada.',
  ],
  roteiro: [
    { nome: 'Problematização', instrucoes: 'Fenômeno do cotidiano ou pergunta investigativa; a turma levanta hipóteses.' },
    { nome: 'Explanação dos conceitos', instrucoes: 'Conceitos e modelos científicos em linguagem clara, com grandezas e unidades corretas.' },
    { nome: 'Experimento ou demonstração', instrucoes: 'Atividade prática com materiais de baixo custo, passo a passo, com aviso de segurança quando houver risco.' },
    { nome: 'Aplicações e exercícios', instrucoes: 'Situações-problema e exercícios, com unidades conferidas.' },
    FECHAMENTO,
  ],
  prova: 'Questões numéricas trazem os dados com unidade no enunciado e a resposta com unidade (ex.: "12 m/s"), no Sistema Internacional; só use dados e situações reais ou claramente hipotéticas.\n',
  visao: '"formulas": [{ "latex": "LaTeX sem $ (deixe a lista vazia se o tema não tiver fórmulas)", "significado": "string, com a unidade de cada grandeza" }],\n  "experimento_sugerido": "string (materiais simples e seguros; vazio se não couber)"',
};

const PROVA_HUMANAS = 'Questões de interpretação trazem a fonte (texto, trecho, dado ou descrição de mapa/imagem) dentro do enunciado, com autor ou instituição e ano só se tiver certeza. Datas, nomes e dados só quando tiver certeza; dado numérico sempre com fonte e ano. Nas discursivas, a resposta esperada é a ideia central em uma ou duas frases.\n';

const humanas = (contextualizacao, fonte, regras) => ({
  prova: PROVA_HUMANAS,
  regras,
  roteiro: [
    { nome: 'Problematização', instrucoes: 'Pergunta ou situação que liga o tema ao presente e à realidade dos alunos; levantamento do que a turma já sabe.' },
    { nome: 'Contextualização', instrucoes: contextualizacao },
    fonte,
    { nome: 'Atividade e debate', instrucoes: 'Atividade em grupo, estudo de caso ou debate guiado, com papéis e regras claras e respeito às diferentes opiniões.' },
    FECHAMENTO,
  ],
  visao: '"fontes": [{ "tipo": "documento|imagem|mapa|dado|texto", "descricao": "string", "referencia": "autor ou instituição, título e data, SÓ se tiver certeza de que existe; senão string vazia" }]',
});

const BASES = {
  matematica: { regras: [], roteiro: null, prova: '', visao: '"formulas": [{ "latex": "LaTeX sem $", "significado": "string" }]' },
  ciencias: CIENCIAS,
  fisica: { ...CIENCIAS, regras: [...CIENCIAS.regras, 'Apresente cada fórmula com o significado e a unidade de cada grandeza.'] },
  quimica: { ...CIENCIAS, regras: [...CIENCIAS.regras, 'Use nomenclatura oficial (IUPAC) e equações químicas balanceadas.'] },
  biologia: { ...CIENCIAS, visao: '"experimento_sugerido": "string (materiais simples e seguros; vazio se não couber)"' },
  historia: humanas(
    'Explicação do período e dos processos: quando, onde, quem e por quê, com uma linha do tempo simples.',
    { nome: 'Análise de fontes históricas', instrucoes: 'Leitura guiada de um documento, imagem, mapa ou objeto histórico que exista de verdade, com a referência. Se não tiver certeza da referência, descreva o tipo de fonte e peça ao professor que escolha uma.' },
    ['Use datas, nomes e acontecimentos só quando tiver certeza; o que for incerto vai com [CONFERIR].', 'Quando houver, apresente diferentes interpretações historiográficas.', 'Evite anacronismos: não use instituições, termos e práticas de épocas posteriores ao período tratado (ex.: mercado de ações, investidores, produção industrial no feudalismo ou na transição para o capitalismo). Cuidado com tendências por século (ex.: no século XIV a população europeia caiu, com a fome e a Peste Negra).', 'Não simplifique processos longos em uma única causa: explique que foram graduais e com várias causas.'],
  ),
  geografia: humanas(
    'Conceitos geográficos (paisagem, lugar, território, região, escala) aplicados ao tema.',
    { nome: 'Leitura de mapas e dados', instrucoes: 'Interpretação de mapa, gráfico, tabela ou imagem de satélite, com a fonte (IBGE, INPE, ONU...). Sem números inventados: se não souber o dado atual, indique onde o professor pode buscá-lo.' },
    ['Dados de população, área, economia ou clima só com fonte e ano; se não souber o valor, não invente.'],
  ),
  filosofia: humanas(
    'Apresentação do problema filosófico, dos conceitos e do pensador, em linguagem acessível.',
    { nome: 'Leitura de texto filosófico', instrucoes: 'Trecho curto de um filósofo, com autor e obra. Se não tiver certeza das palavras exatas, explique a ideia com suas palavras, sem aspas, e indique a obra.' },
    ['Atribua ideias e citações só a quem realmente as formulou; na dúvida, parafraseie sem aspas.'],
  ),
  sociologia: humanas(
    'Conceitos sociológicos e autores clássicos ligados ao tema, com exemplos da realidade brasileira.',
    { nome: 'Análise de caso e dados', instrucoes: 'Estudo de caso ou dados sociais de fonte reconhecida (IBGE, pesquisas acadêmicas), com a fonte indicada.' },
    ['Não use estatísticas sem fonte; trate temas sensíveis com respeito, sem estereótipos.'],
  ),
  lingua_portuguesa: {
    regras: ['Gramática sempre contextualizada, a partir de textos e situações reais de uso.', 'Nunca atribua a um autor um texto que ele não escreveu; texto criado para a aula deve ser apresentado como tal.'],
    roteiro: [
      { nome: 'Leitura do texto-base', instrucoes: 'Texto curto do gênero estudado (criado para a aula ou de autor real, com a referência).' },
      { nome: 'Compreensão e interpretação', instrucoes: 'Perguntas de localização de informação, inferência e apreciação crítica do texto.' },
      { nome: 'Análise linguística', instrucoes: 'O fenômeno da língua observado no próprio texto, com os efeitos de sentido.' },
      { nome: 'Produção', instrucoes: 'Produção oral ou escrita orientada, com critérios claros de avaliação.' },
      FECHAMENTO,
    ],
    prova: 'Toda questão de interpretação traz o texto (ou o trecho) COMPLETO dentro do enunciado, entre aspas: texto criado para a prova (diga "Texto criado para esta prova") ou de autor real, com autor e obra só se tiver certeza. Nunca escreva "leia o texto da aula".\nAs alternativas erradas são plausíveis e não repetem o texto da certa; nas discursivas a resposta é a ideia esperada em uma ou duas frases.\n',
    visao: '"generos_textuais": ["gêneros ligados ao tema"]',
  },
  redacao: {
    regras: ['Use a matriz oficial da redação do ENEM: cinco competências, de 0 a 200 pontos cada, e o respeito aos direitos humanos.'],
    roteiro: [
      { nome: 'Leitura da proposta e da coletânea', instrucoes: 'Proposta de redação e textos motivadores; identificação do tema e do recorte.' },
      { nome: 'Estrutura do texto dissertativo-argumentativo', instrucoes: 'Introdução com tese, desenvolvimento com argumentos e conclusão com proposta de intervenção.' },
      { nome: 'Repertório e argumentação', instrucoes: 'Repertório sociocultural pertinente e estratégias argumentativas.' },
      { nome: 'Escrita e revisão com a rubrica', instrucoes: 'Escrita orientada e revisão pelas cinco competências do ENEM.' },
      FECHAMENTO,
    ],
    prova: 'Questões de múltipla escolha sobre as 5 competências da rubrica do ENEM, a estrutura do texto dissertativo-argumentativo, a proposta de intervenção e a coesão, cada uma com um trecho de exemplo dentro do enunciado. A questão discursiva é UMA proposta de redação no formato do ENEM: tema, Texto I e Texto II (criados para a prova ou de fonte real com autor e ano só se tiver certeza), e a instrução do texto dissertativo-argumentativo; a resposta e a resolução são preenchidas pelo sistema com a rubrica oficial.\n',
    quantidade: { multipla: 4, discursiva: 1 },
    visao: '"generos_textuais": ["string"]',
  },
  lingua_inglesa: {
    regras: ['Textos e falas para os alunos em inglês simples, adequado à série; explicações e orientações ao professor em português.'],
    roteiro: [
      { nome: 'Aquecimento (warm-up)', instrucoes: 'Atividade rápida em inglês que ativa o que a turma já sabe sobre o tema.' },
      { nome: 'Vocabulário', instrucoes: 'Palavras e expressões novas, com pronúncia aproximada e exemplo de uso.' },
      { nome: 'Uso da língua', instrucoes: 'Diálogo ou texto curto em inglês mostrando a estrutura em uso, explicada em português.' },
      { nome: 'Prática', instrucoes: 'Atividades de listening (com o script), speaking, reading ou writing.' },
      FECHAMENTO,
    ],
    prova: 'As questões são em inglês simples, adequado à série, com o texto ou a frase dentro do enunciado; questão de listening traz o script entre aspas, para o professor ler em voz alta. Só uma alternativa correta e sem pegadinhas de ortografia.\n',
    visao: '"vocabulario": [{ "palavra": "string em inglês", "pronuncia": "pronúncia aproximada", "traducao": "string" }]',
  },
  arte: {
    regras: ['Cite obras e artistas reais com dados corretos (autor, ano, técnica); na dúvida, não cite.', 'Propostas práticas com materiais acessíveis e baratos (papel, lápis, sucata, corpo e voz).'],
    roteiro: [
      { nome: 'Apreciação', instrucoes: 'Observação e leitura de uma obra ou manifestação artística real, com autor, data e técnica.' },
      { nome: 'Contextualização', instrucoes: 'Contexto histórico e cultural, linguagem artística e técnica.' },
      { nome: 'Proposta prática', instrucoes: 'Criação com materiais acessíveis, sem exigir material caro.' },
      { nome: 'Socialização e avaliação', instrucoes: 'Apresentação dos trabalhos e conversa com critérios de avaliação criativa.' },
      FECHAMENTO,
    ],
    prova: 'Cite obras e artistas só se tiver certeza (autor, ano e técnica corretos); as questões avaliam observação, linguagem artística e contexto, nunca decorar datas. Discursivas aceitam respostas diferentes, com os critérios na resolução.\n',
    visao: '"obras_referencia": [{ "obra": "string", "artista": "string", "ano": "string (vazio se não tiver certeza)" }]',
  },
  educacao_fisica: {
    regras: ['Atividades seguras, inclusivas e adaptáveis ao espaço (quadra, pátio ou sala); nunca exclua alunos com limitação física.'],
    roteiro: [
      { nome: 'Acolhida e aquecimento', instrucoes: 'Conversa inicial sobre a prática e aquecimento articular e cardiovascular.' },
      { nome: 'Atividade principal', instrucoes: 'Prática corporal com regras, organização da turma e variações para quadra, pátio ou sala.' },
      { nome: 'Adaptações e segurança', instrucoes: 'Ajustes para alunos com limitação física ou deficiência e cuidados de segurança.' },
      { nome: 'Volta à calma', instrucoes: 'Alongamento e respiração.' },
      { nome: 'Roda de conversa', instrucoes: 'Reflexão sobre a prática e fechamento da aula.' },
    ],
    prova: 'As questões avaliam regras, fundamentos, saúde e segurança da prática corporal (não o desempenho físico do aluno). Discursivas pedem justificativa com as próprias palavras.\n',
    visao: '"materiais": ["materiais simples necessários"]',
  },
};

export const baseDaMateria = (materia) => BASES[materia] || BASES[MATERIA_PADRAO];

/** Nomes das etapas do plano de aula, na ordem. */
export function etapasDoPlano(materia) {
  const roteiro = baseDaMateria(materia).roteiro;
  return roteiro ? roteiro.map((e) => e.nome) : ETAPAS_DO_PLANO;
}

/** Roteiro do plano em texto, para o prompt. */
export function roteiroDoPlano(materia) {
  const roteiro = baseDaMateria(materia).roteiro;
  if (!roteiro) return `${roteiroParaPrompt()}\n6. Fechamento: resumo das ideias principais e tarefa.`;
  return roteiro.map((e, i) => `${i + 1}. ${e.nome}: ${e.instrucoes}`).join('\n');
}
