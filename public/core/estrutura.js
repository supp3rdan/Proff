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

const SEM_FORMULAS = true;
const humanas = (fonte) => ({
  semFormulas: SEM_FORMULAS,
  secoes: {
    introducao: { titulo: 'Problematização', subtitulo: 'Uma pergunta que liga o tema ao presente', etapa: 'Problematização' },
    teoria: {
      titulo: 'Contextualização', subtitulo: 'Quando, onde, quem e por quê', etapa: 'Contextualização',
      instrucoes: 'Explique o tema com clareza: quando, onde, quem e por quê, em linguagem acessível. Datas, nomes e dados só com certeza (o que for incerto leva [CONFERIR]). Use "destaque" para a ideia-chave.',
    },
    aplicacoes: {
      titulo: fonte.titulo, subtitulo: fonte.subtitulo, etapa: fonte.etapa,
      instrucoes: fonte.instrucoes,
      material: '"exemplos": 1 ou 2 análises { "enunciado" (a fonte, com autor/instituição, título e ano só se tiver certeza, e a pergunta), "passos" (leitura guiada, um passo por item), "resposta" (o que a turma deve concluir) }.',
      slides: 'slides do tipo "exemplo" (titulo, enunciado = a fonte e a pergunta, passos = leitura guiada, resposta = conclusão esperada), um por análise.',
      artigo: '"paragrafos": 1 parágrafo de introdução. "exemplos": 1 a 2 análises guiadas com passos curtos. "caixas": 1 "atencao" lembrando de checar a fonte.',
    },
    pratica: {
      titulo: 'Atividade e debate', subtitulo: 'Agora é com a turma', etapa: 'Atividade e debate',
      instrucoes: 'Atividade em grupo ou debate guiado, com papéis e regras claras, e perguntas de revisão (tipo "exercicio") que aceitam argumentos diferentes, desde que fundamentados.',
      material: '"exercicios": 2 ou 3 atividades { "enunciado" (pergunta, estudo de caso ou tema de debate), "resposta" (pontos esperados na resposta) }.',
      slides: 'slides do tipo "exercicio" (titulo, enunciado, resposta = pontos esperados), um por atividade.',
      artigo: '"paragrafos": 1 parágrafo curto. "exercicios": 3 a 4 perguntas com a resposta esperada e uma dica.',
    },
  },
});

const AJUSTES_NOVOS = {
  historia: humanas({
    titulo: 'Análise de fontes históricas', subtitulo: 'O que o documento diz e o que ele deixa de dizer', etapa: 'Análise de fontes históricas',
    instrucoes: 'Leitura guiada de uma fonte histórica que exista de verdade (documento, imagem, mapa ou objeto), com a referência. Se não tiver certeza da referência, descreva o tipo de fonte e peça ao professor que escolha uma. Quem produziu, para quem e com que intenção.',
  }),
  geografia: humanas({
    titulo: 'Leitura de mapas e dados', subtitulo: 'Interpretar o espaço com mapas, gráficos e tabelas', etapa: 'Leitura de mapas e dados',
    instrucoes: 'Interpretação de mapa, gráfico, tabela ou imagem de satélite, com a fonte (IBGE, INPE, ONU...) e o ano. Sem números inventados: se não souber o dado, indique onde o professor pode buscá-lo.',
  }),
  lingua_inglesa: {
    semFormulas: SEM_FORMULAS,
    secoes: {
      introducao: {
        titulo: 'Warm-up', subtitulo: 'Vamos aquecer em inglês', etapa: 'Aquecimento (warm-up)',
        instrucoes: 'Atividade rápida em inglês que ativa o que a turma já sabe sobre o tema: perguntas simples, imagem ou mímica.',
        material: '"conteudo": 3 a 5 perguntas ou comandos curtos EM INGLÊS para o aquecimento, cada um seguido da tradução entre parênteses.',
        slides: 'slides do tipo "conteudo": cada tópico é uma frase curta em inglês (com a tradução entre parênteses). Sem fórmulas.',
        artigo: '"paragrafos": 2 parágrafos curtos em português que apresentam o tema, com 2 ou 3 frases em inglês. "caixas": 1 "curiosidade".',
      },
      teoria: {
        titulo: 'Vocabulário', subtitulo: 'Palavras e expressões novas', etapa: 'Vocabulário',
        instrucoes: 'Palavras e expressões novas em inglês, cada uma com pronúncia aproximada para brasileiros e um exemplo de uso. Use "destaque" para a palavra mais importante.',
        material: '"conteudo": 6 a 10 itens no formato "palavra (pronúncia aproximada) = tradução: frase de exemplo em inglês". "ideias_chave": 2 a 3 dicas de pronúncia ou de uso.',
        slides: 'slides do tipo "conteudo": titulo, topicos = "palavra (pronúncia) = tradução" e destaque = a palavra-chave. Sem fórmulas.',
        artigo: '"paragrafos": 2 a 3 parágrafos em português que ensinam o vocabulário, com a pronúncia aproximada de cada palavra. SEM fórmulas. "caixas": 1 "definicao" e 1 "dica".',
      },
      aplicacoes: {
        titulo: 'Language in use', subtitulo: 'A estrutura em uso', etapa: 'Uso da língua',
        instrucoes: 'Diálogo ou texto curto em inglês simples mostrando a estrutura em uso, e a explicação em português, passo a passo.',
        material: '"exemplos": 2 ou 3 situações { "enunciado" (frase ou diálogo curto em inglês), "passos" (explicação da estrutura em português), "resposta" (a frase correta ou a tradução) }.',
        slides: 'slides do tipo "exemplo" (titulo, enunciado = frase ou diálogo em inglês, passos = explicação em português, resposta), um por situação.',
        artigo: '"paragrafos": 1 parágrafo. "exemplos": 2 a 3 frases ou diálogos em inglês com a explicação em passos curtos. "caixas": 1 "atencao" sobre um erro comum de brasileiros.',
      },
      pratica: {
        titulo: 'Practice', subtitulo: 'Listening, speaking, reading e writing', etapa: 'Prática',
        instrucoes: 'Atividades de listening (com o script do áudio para o professor ler em voz alta), speaking, reading ou writing, com a resposta esperada.',
        material: '"exercicios": 3 atividades { "enunciado" (em inglês; no listening, comece com "Listen:" e traga o script entre aspas), "resposta" }.',
        slides: 'slides do tipo "exercicio" (titulo, enunciado em inglês, resposta), um por atividade.',
        artigo: '"paragrafos": 1 parágrafo curto. "exercicios": 3 a 4 atividades em inglês com resposta e uma dica em português.',
      },
    },
  },
  arte: {
    semFormulas: SEM_FORMULAS,
    secoes: {
      introducao: {
        titulo: 'Apreciação', subtitulo: 'Olhar, escutar e perceber', etapa: 'Apreciação',
        instrucoes: 'Observação e leitura de uma obra ou manifestação artística que exista de verdade, com artista, ano e técnica só se tiver certeza; na dúvida, descreva o tipo de obra e peça ao professor que escolha uma.',
        material: '"conteudo": 3 a 6 frases: a obra ou manifestação (com artista, ano e técnica só se tiver certeza), perguntas de observação (o que vemos, que sensações, que cores e formas).',
        slides: 'slides do tipo "conteudo": a obra e perguntas de observação. Sem fórmulas.',
        artigo: '"paragrafos": 2 parágrafos que convidam a observar a obra. "caixas": 1 "curiosidade".',
      },
      teoria: {
        titulo: 'Contextualização', subtitulo: 'Época, lugar e linguagem artística', etapa: 'Contextualização',
        instrucoes: 'Contexto histórico e cultural, linguagem artística e técnica, em linguagem simples. Datas e nomes só com certeza.',
      },
      aplicacoes: {
        titulo: 'Proposta prática', subtitulo: 'Vamos criar', etapa: 'Proposta prática',
        instrucoes: 'Criação com materiais acessíveis e baratos (papel, lápis, sucata, corpo e voz), em passos numerados; avise sobre riscos (tesoura, cola quente, tinta) e adapte para quem tem limitações.',
        material: '"exemplos": 1 ou 2 propostas { "enunciado" (o desafio criativo e os materiais), "passos" (um passo por item), "resposta" (o que se espera do resultado) }.',
        slides: 'slides do tipo "exemplo" (titulo, enunciado = desafio e materiais, passos, resposta = resultado esperado), um por proposta.',
        artigo: '"paragrafos": 1 parágrafo. "exemplos": 1 a 2 propostas com passos curtos. "caixas": 1 "dica" de materiais alternativos.',
      },
      pratica: {
        titulo: 'Socialização e avaliação', subtitulo: 'Mostrar, conversar e avaliar', etapa: 'Socialização e avaliação',
        instrucoes: 'Apresentação dos trabalhos e conversa com critérios de avaliação criativa (processo, uso da linguagem, ousadia, cuidado).',
        material: '"exercicios": 2 ou 3 perguntas para a roda de conversa e critérios { "enunciado", "resposta" (o que se espera ouvir ou o critério) }.',
        slides: 'slides do tipo "exercicio" (titulo, enunciado, resposta = o que se espera), um por pergunta ou critério.',
        artigo: '"paragrafos": 1 parágrafo curto. "exercicios": 3 perguntas de reflexão com resposta esperada e uma dica.',
      },
    },
  },
  educacao_fisica: {
    semFormulas: SEM_FORMULAS,
    secoes: {
      introducao: {
        titulo: 'Acolhida e aquecimento', subtitulo: 'Preparar o corpo e a turma', etapa: 'Acolhida e aquecimento',
        instrucoes: 'Conversa inicial sobre a prática e aquecimento articular e cardiovascular em passos curtos, com tempo de cada um.',
        material: '"conteudo": 4 a 6 passos curtos do aquecimento (cada um com o tempo) e 1 pergunta de abertura sobre a prática.',
        slides: 'slides do tipo "conteudo": cada tópico é um passo do aquecimento com o tempo. Sem fórmulas.',
        artigo: '"paragrafos": 2 parágrafos que explicam por que aquecer. "caixas": 1 "dica".',
      },
      teoria: {
        titulo: 'Atividade principal', subtitulo: 'A prática corporal do dia', etapa: 'Atividade principal',
        instrucoes: 'Prática corporal com regras, organização da turma e variações para quadra, pátio ou sala. Use "destaque" para a regra mais importante.',
        material: '"conteudo": 6 a 10 itens: objetivo da atividade, regras, organização da turma (grupos, rodízio) e variações para quadra, pátio ou sala. "ideias_chave": 2 a 3 regras de convivência.',
        slides: 'slides do tipo "conteudo" (titulo, topicos = regras e organização, destaque = regra principal). Sem fórmulas.',
        artigo: '"paragrafos": 3 a 5 parágrafos que explicam a atividade, os fundamentos e as regras. SEM fórmulas. "caixas": 1 "definicao" e 1 "dica".',
      },
      aplicacoes: {
        titulo: 'Adaptações e segurança', subtitulo: 'Todos participam, com cuidado', etapa: 'Adaptações e segurança',
        instrucoes: 'Ajustes para alunos com limitação física ou deficiência (a atividade muda, ninguém fica de fora) e cuidados de segurança com espaço, materiais e hidratação.',
        material: '"exemplos": 2 ou 3 situações { "enunciado" (a limitação ou o risco), "passos" (como adaptar ou prevenir, um por item), "resposta" (como todos participam com segurança) }.',
        slides: 'slides do tipo "exemplo" (titulo, enunciado = situação, passos = adaptação ou cuidado, resposta), um por situação.',
        artigo: '"paragrafos": 1 parágrafo. "exemplos": 2 a 3 situações com adaptações em passos curtos. "caixas": 1 "atencao" sobre segurança.',
      },
      pratica: {
        titulo: 'Volta à calma e conversa', subtitulo: 'Desacelerar e refletir', etapa: 'Volta à calma',
        instrucoes: 'Alongamento e respiração, e uma roda de conversa sobre a prática (o que aprendemos, como nos sentimos, o que melhorar).',
        material: '"exercicios": 2 ou 3 itens { "enunciado" (exercício de alongamento ou pergunta da roda de conversa), "resposta" (como fazer ou o que se espera ouvir) }.',
        slides: 'slides do tipo "exercicio" (titulo, enunciado, resposta), um por alongamento ou pergunta.',
        artigo: '"paragrafos": 1 parágrafo curto. "exercicios": 3 itens (alongamentos ou perguntas de reflexão) com resposta e uma dica.',
      },
    },
  },
};
Object.assign(AJUSTES_DA_MATERIA, AJUSTES_NOVOS);

// Ensino Médio (Passo 4). Física e Química mantêm a parte de fórmulas, com unidades.
const exatasDoMedio = (formulas) => ({
  secoes: {
    introducao: { titulo: 'Problematização', subtitulo: 'Um fenômeno para explicar', etapa: 'Problematização' },
    teoria: {
      titulo: 'Explanação dos conceitos', subtitulo: 'O modelo científico em palavras simples', etapa: 'Explanação dos conceitos',
      instrucoes: 'Conceitos e modelos científicos em linguagem clara, com analogias e SEM fórmulas; toda grandeza citada vem com a unidade do Sistema Internacional. Use o campo "destaque" para a ideia-chave do slide.',
    },
    formulas,
    aplicacoes: {
      titulo: 'Problemas resolvidos', subtitulo: 'Usando o que aprendemos', etapa: 'Aplicações e exercícios',
      instrucoes: 'Problemas resolvidos passo a passo (tipo "exemplo"), do direto ao contextualizado, com os dados, a unidade de cada grandeza e a conferência da unidade da resposta.',
    },
    pratica: {
      titulo: 'Aplicações e exercícios', subtitulo: 'Exercícios para a turma', etapa: 'Aplicações e exercícios',
      instrucoes: 'Exercícios para a turma resolver (tipo "exercicio"), do mais fácil ao mais desafiador, com a resposta e as unidades.',
    },
  },
});

Object.assign(AJUSTES_DA_MATERIA, {
  fisica: exatasDoMedio({
    titulo: 'Equações e unidades', subtitulo: 'A ideia em linguagem da Física', etapa: 'Explanação dos conceitos',
    instrucoes: 'Apresente as equações ligando cada uma à ideia explicada na teoria. Coloque a equação no campo "formula" e use os tópicos para dizer o significado e a unidade de cada grandeza (SI) e quando usar.',
  }),
  quimica: exatasDoMedio({
    titulo: 'Equações e fórmulas', subtitulo: 'A ideia em linguagem da Química', etapa: 'Explanação dos conceitos',
    instrucoes: 'Apresente fórmulas e equações químicas ligadas à teoria. Equações SEMPRE balanceadas, com a nomenclatura oficial (IUPAC); coloque a equação no campo "formula" e explique cada substância, a quantidade e a unidade (mol, g, L).',
  }),
  biologia: AJUSTES_DA_MATERIA.ciencias,
  filosofia: humanas({
    titulo: 'Leitura de texto filosófico', subtitulo: 'Ler devagar, com o pensador na mesa', etapa: 'Leitura de texto filosófico',
    instrucoes: 'Trecho curto de um filósofo, com autor e obra. Se não tiver certeza das palavras exatas, explique a ideia com as suas palavras, SEM aspas, e indique a obra; nunca invente citação.',
  }),
  sociologia: humanas({
    titulo: 'Análise de caso e dados', subtitulo: 'Da teoria à realidade social', etapa: 'Análise de caso e dados',
    instrucoes: 'Estudo de caso (criado para a aula, dizendo que é fictício) ou dados sociais de fonte reconhecida (IBGE, pesquisas acadêmicas) com fonte e ano. Trate temas sensíveis com respeito, sem estereótipos.',
  }),
  redacao: {
    semFormulas: SEM_FORMULAS,
    secoes: {
      introducao: {
        titulo: 'Leitura da proposta', subtitulo: 'Tema, recorte e textos motivadores', etapa: 'Leitura da proposta e da coletânea',
        instrucoes: 'Proposta de redação no formato do ENEM (tema, textos motivadores e instruções); identificação do tema e do recorte. Textos motivadores criados para a aula devem ser apresentados como tal; dados só com fonte e ano.',
        material: '"conteudo": a proposta (tema entre aspas), 2 textos motivadores curtos (Texto I e Texto II) e 3 perguntas para identificar tema e recorte.',
        slides: 'slides do tipo "conteudo": o tema, os textos motivadores (topicos = trechos) e as perguntas de leitura. Sem fórmulas.',
        artigo: '"paragrafos": a proposta e os textos motivadores, e 1 parágrafo sobre como identificar o recorte. "caixas": 1 "dica".',
      },
      teoria: {
        titulo: 'Estrutura dissertativo-argumentativa', subtitulo: 'Introdução, desenvolvimento e conclusão', etapa: 'Estrutura do texto dissertativo-argumentativo',
        instrucoes: 'Estrutura do texto: introdução com tese, desenvolvimento com argumentos e conclusão com proposta de intervenção (agente, ação, meio ou modo, finalidade e detalhamento), e as 5 competências da rubrica do ENEM.',
        material: '"conteudo": 6 a 9 itens explicando introdução, desenvolvimento e conclusão e a proposta de intervenção, com um exemplo curto de cada. "ideias_chave": as 5 competências da rubrica do ENEM em uma frase cada.',
        slides: 'slides do tipo "conteudo" (titulo, topicos, destaque = a ideia-chave). Um slide deve listar as 5 competências do ENEM. Sem fórmulas.',
        artigo: '"paragrafos": 3 a 5 parágrafos que explicam a estrutura do texto e a rubrica. SEM fórmulas. "caixas": 1 "definicao" (proposta de intervenção) e 1 "dica".',
      },
      aplicacoes: {
        titulo: 'Repertório e argumentação', subtitulo: 'Ideias, exemplos e conectivos', etapa: 'Repertório e argumentação',
        instrucoes: 'Repertório sociocultural pertinente (fatos, obras, leis, dados de fonte conhecida, com certeza) e estratégias de argumentação, em exemplos de parágrafos analisados passo a passo.',
        material: '"exemplos": 2 ou 3 análises { "enunciado" (um parágrafo de argumentação de exemplo, criado para a aula), "passos" (tese, argumento, repertório, conectivos), "resposta" (como melhorar ou o que ele faz bem) }.',
        slides: 'slides do tipo "exemplo" (titulo, enunciado = parágrafo de exemplo, passos = análise, resposta), um por análise.',
        artigo: '"paragrafos": 1 parágrafo. "exemplos": 2 a 3 parágrafos de exemplo analisados em passos curtos. "caixas": 1 "atencao" sobre repertório sem fonte.',
      },
      pratica: {
        titulo: 'Escrita e revisão com a rubrica', subtitulo: 'Escrever, revisar e pontuar', etapa: 'Escrita e revisão com a rubrica',
        instrucoes: 'Escrita orientada e revisão em duplas pelas 5 competências do ENEM, com lista de verificação.',
        material: '"exercicios": 2 ou 3 atividades { "enunciado" (comando de escrita ou revisão), "resposta" (critérios da rubrica que a atividade treina) }.',
        slides: 'slides do tipo "exercicio" (titulo, enunciado, resposta = critérios da rubrica), um por atividade.',
        artigo: '"paragrafos": 1 parágrafo curto. "exercicios": 3 atividades de escrita ou revisão com critérios e uma dica.',
      },
    },
  },
});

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
      const { imagem, ...resto } = s; // imagem só entra pelo professor (com crédito conferido), nunca pela IA
      const limpo = { ...resto, tipo, secao: secaoId };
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
    materia: entrada.materia || MATERIA_PADRAO, // a capa só leva o π em Matemática
    subtitulo: rotuloSerie(entrada.serie, { longo: true }),
    notas: (plano?.objetivos || []).length ? `Objetivos: ${plano.objetivos.join('; ')}` : '',
  };
  const partes = secoesDaMateria(entrada.materia || MATERIA_PADRAO);
  const meio = partes.flatMap((s) => secoes[s.id] || []);
  return organizarAula({ titulo: capa.titulo, slides: [capa, ...meio, resumoAutomatico(secoes, plano)] }, partes);
}
