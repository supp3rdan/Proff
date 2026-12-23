// Respostas de exemplo para testar o Proff sem chave de API (LLM_MOCK=1).
// Vêm como texto com LaTeX de barra simples, igual muitos modelos respondem,
// para exercitar o reparo feito em extrairJSON.

import { repararLatex } from './llm.js?v=__VERSAO__';
import { respostaDaMateria } from './mock-materias.js?v=__VERSAO__';

const PLANO = String.raw`{
  "titulo": "Função afim: lei de formação e gráfico",
  "duracao": "2 aulas de 50 minutos",
  "habilidades_bncc": [
    { "codigo": "EM13MAT302", "descricao": "Construir modelos com funções polinomiais de 1º e 2º graus para resolver problemas em contextos diversos." }
  ],
  "objetivos": [
    "Reconhecer a lei de formação $f(x) = ax + b$",
    "Interpretar os coeficientes $a$ e $b$",
    "Construir e ler o gráfico da função afim"
  ],
  "conhecimentos_previos": ["Plano cartesiano", "Equações do 1º grau"],
  "recursos": ["Quadro", "Projetor", "Papel quadriculado"],
  "etapas": [
    { "nome": "Introdução ao assunto", "duracao": "10 min", "descricao": "Conta de táxi e de aplicativo: quanto pagamos por uma corrida? Os alunos estimam valores." },
    { "nome": "Explanação teórica", "duracao": "20 min", "descricao": "Ideia de grandeza que depende de outra, valor fixo e valor que cresce sempre do mesmo jeito, em palavras e com tabelas." },
    { "nome": "Fórmulas e propriedades", "duracao": "20 min", "descricao": "Lei de formação $f(x) = ax + b$, significado de $a$ e $b$, raiz e crescimento." },
    { "nome": "Aplicações e exemplos resolvidos", "duracao": "20 min", "descricao": "Dois exemplos resolvidos no quadro, um direto e um contextualizado." },
    { "nome": "Prática", "duracao": "20 min", "descricao": "Exercícios em duplas com correção coletiva." },
    { "nome": "Fechamento", "duracao": "10 min", "descricao": "Resumo das ideias principais e tarefa de casa." }
  ],
  "avaliacao": "Observação da participação e correção dos exercícios em duplas.",
  "tarefa_casa": "Pesquisar uma situação do dia a dia que possa ser modelada por uma função afim.",
  "adaptacoes": "Oferecer tabela de valores pronta para alunos com dificuldade em montar o gráfico."
}`;

const SLIDES = String.raw`{
  "titulo": "Função afim",
  "slides": [
    { "tipo": "capa", "titulo": "Função afim", "subtitulo": "1º ano do Ensino Médio", "notas": "Pergunte quem já pegou táxi ou aplicativo de transporte." },
    { "tipo": "conteudo", "secao": "introducao", "titulo": "Quanto custa a corrida?", "topicos": ["Bandeirada: R$ 5,00", "Cada km: R$ 2,50", "Quanto pago por 10 km? E por 20 km?"], "notas": "Deixe a turma estimar antes de calcular." },
    { "tipo": "conteudo", "secao": "introducao", "titulo": "Onde isso aparece?", "topicos": ["Conta de luz e de água", "Salário com comissão", "Plano de celular"], "destaque": "Sempre que há um valor fixo mais um valor que cresce por unidade.", "notas": "Peça outros exemplos aos alunos." },
    { "tipo": "conteudo", "secao": "teoria", "titulo": "Uma coisa depende da outra", "topicos": ["O preço depende da distância", "Mais km, mais caro", "Cada km a mais soma sempre o mesmo valor"], "destaque": "O preço varia de forma constante com a distância.", "notas": "Monte uma tabela km × preço no quadro." },
    { "tipo": "conteudo", "secao": "teoria", "titulo": "Parte fixa e parte que varia", "topicos": ["Parte fixa: paga mesmo sem andar", "Parte variável: depende de quantos km", "Preço = fixo + variável"], "destaque": "Toda função afim tem um valor inicial e uma taxa de variação.", "notas": "Ainda sem letras: só a ideia." },
    { "tipo": "conteudo", "secao": "formulas", "titulo": "Lei de formação", "topicos": ["$a$ é a taxa de variação", "$b$ é o valor inicial", "No táxi: $a = 2{,}5$ e $b = 5$"], "formula": "f(x) = ax + b", "notas": "Relacione cada letra com a ideia de parte fixa e parte variável." },
    { "tipo": "conteudo", "secao": "formulas", "titulo": "Crescente ou decrescente?", "topicos": ["$a > 0$: crescente", "$a < 0$: decrescente", "Raiz: onde $f(x) = 0$"], "formula": "x = -\frac{b}{a}", "notas": "Desenhe as duas retas no quadro." },
    { "tipo": "exemplo", "secao": "aplicacoes", "titulo": "Exemplo 1", "enunciado": "Calcule $f(10)$ para $f(x) = 2{,}5x + 5$.", "passos": ["Substitua $x$ por 10: $f(10) = 2{,}5 \cdot 10 + 5$", "Multiplique: $25 + 5$", "Some: $f(10) = 30$"], "resposta": "R$ 30,00", "notas": "Mostre que o resultado responde à pergunta inicial." },
    { "tipo": "exemplo", "secao": "aplicacoes", "titulo": "Exemplo 2", "enunciado": "Ache a raiz de $f(x) = 3x - 6$.", "passos": ["Faça $f(x) = 0$: $3x - 6 = 0$", "Isole $x$: $3x = 6$", "Divida: $x = 2$"], "resposta": "$x = 2$", "notas": "A raiz é onde a reta corta o eixo $x$." },
    { "tipo": "exercicio", "secao": "pratica", "titulo": "Sua vez!", "enunciado": "Para $f(x) = -2x + 8$, calcule $f(3)$.", "resposta": "$f(3) = 2$", "notas": "Dê 3 minutos e peça que comparem com o colega." },
    { "tipo": "exercicio", "secao": "pratica", "titulo": "Desafio", "enunciado": "Qual a raiz de $g(x) = 4x + 2$?", "resposta": "$x = -\frac{1}{2}$", "notas": "Atenção ao sinal negativo." },
    { "tipo": "resumo", "titulo": "Resumo", "topicos": ["$f(x) = ax + b$", "$a$: taxa de variação; $b$: valor inicial", "Raiz: $x = -\frac{b}{a}$"], "notas": "Passe a tarefa de casa." }
  ]
}`;

const PROVA = String.raw`{
  "titulo": "Avaliação: Função afim",
  "instrucoes": "Leia com atenção. Mostre os cálculos nas questões discursivas.",
  "questoes": [
    { "numero": 1, "tipo": "multipla", "nivel": "fácil", "enunciado": "Se $f(x) = 2x + 3$, quanto vale $f(4)$?", "alternativas": ["8", "9", "11", "12", "14"], "resposta": "C", "resolucao": ["$f(4) = 2 \cdot 4 + 3$", "$= 8 + 3 = 11$"] },
    { "numero": 2, "tipo": "multipla", "nivel": "fácil", "enunciado": "Na função $f(x) = -x + 5$, o coeficiente angular é:", "alternativas": ["5", "1", "-1", "-5", "0"], "resposta": "C", "resolucao": ["O coeficiente angular é o número que multiplica $x$: $-1$"] },
    { "numero": 3, "tipo": "multipla", "nivel": "médio", "enunciado": "A raiz de $f(x) = 5x - 15$ é:", "alternativas": ["-3", "3", "5", "15", "-15"], "resposta": "B", "resolucao": ["$5x - 15 = 0$", "$x = 3$"] },
    { "numero": 4, "tipo": "multipla", "nivel": "médio", "enunciado": "Um táxi cobra R$ 4,00 fixos mais R$ 3,00 por km. Uma corrida de 6 km custa:", "alternativas": ["R$ 18,00", "R$ 22,00", "R$ 24,00", "R$ 26,00", "R$ 28,00"], "resposta": "B", "resolucao": ["$f(6) = 3 \cdot 6 + 4 = 22$"] },
    { "numero": 5, "tipo": "discursiva", "nivel": "difícil", "enunciado": "Determine a função afim cujo gráfico passa por $(1, 5)$ e $(3, 9)$.", "alternativas": [], "resposta": "f(x) = 2x + 3", "resolucao": ["$a = \frac{9 - 5}{3 - 1} = 2$", "$5 = 2 \cdot 1 + b \Rightarrow b = 3$"] },
    { "numero": 6, "tipo": "discursiva", "nivel": "médio", "enunciado": "Calcule a raiz de $g(x) = 4x + 2$.", "alternativas": [], "resposta": "x = -1/2", "resolucao": ["$4x + 2 = 0$", "$x = -\frac{1}{2}$"] }
  ]
}`;

// O verificador simulado erra de propósito a questão 3 para mostrar o aviso de revisão.
const RESOLVER = `{ "respostas": [
  { "numero": 1, "resposta": "C" }, { "numero": 2, "resposta": "C" }, { "numero": 3, "resposta": "A" },
  { "numero": 4, "resposta": "B" }, { "numero": 5, "resposta": "2x + 3" }, { "numero": 6, "resposta": "-0,5" }
] }`;

const VISAO = String.raw`{
  "tema": "Função afim",
  "resumo": "Função afim relaciona duas grandezas em que uma varia de forma constante com a outra. Tem um valor inicial e uma taxa de variação.",
  "conceitos_chave": ["Valor inicial", "Taxa de variação", "Gráfico é uma reta", "Raiz"],
  "prerequisitos": ["Plano cartesiano", "Equações do 1º grau"],
  "formulas": [{ "latex": "f(x) = ax + b", "significado": "a é a taxa de variação e b o valor inicial" }],
  "aplicacoes_reais": ["Corrida de táxi", "Conta de luz", "Salário com comissão"],
  "erros_comuns": ["Trocar a e b", "Errar o sinal da raiz"],
  "curiosidade": "O nome 'afim' vem da ideia de afinidade: a reta mantém sempre a mesma inclinação."
}`;

const MATERIAL = String.raw`{
  "conteudo": ["Material de exemplo do modo demonstração."],
  "ideias_chave": [], "formulas": [], "exemplos": [], "exercicios": []
}`;

const ARTIGOS = {
  introducao: String.raw`{
    "titulo": "Por que a corrida de táxi tem a ver com Matemática?",
    "paragrafos": [
      "Imagine que você pediu um carro por aplicativo. Antes mesmo de sair do lugar, já existe um valor a pagar: a bandeirada. Depois, cada quilômetro rodado acrescenta um valor fixo à conta.",
      "Essa forma de calcular aparece em muitas situações do dia a dia: conta de luz, plano de celular, salário com comissão. Em todas elas, existe uma parte fixa e uma parte que cresce sempre do mesmo jeito.",
      "Nesta aula, você vai descobrir que essas situações são descritas por um tipo de função muito importante: a função afim."
    ],
    "caixas": [{ "tipo": "curiosidade", "titulo": "Você sabia?", "texto": "O gráfico de toda função afim é uma reta. Por isso, com apenas dois pontos você já consegue desenhá-lo inteiro." }]
  }`,
  teoria: String.raw`{
    "titulo": "Entendendo a ideia: uma parte fixa e uma parte que varia",
    "paragrafos": [
      "Quando uma grandeza depende de outra, dizemos que existe uma relação entre elas. No táxi, o preço depende da distância percorrida.",
      "Repare que, a cada quilômetro a mais, o preço aumenta sempre a mesma quantia. Essa quantia é chamada de taxa de variação: ela diz o quanto a conta cresce para cada unidade a mais.",
      "Já a bandeirada é o valor inicial: é quanto você paga mesmo sem andar nada. Toda função afim tem essas duas partes.",
      "Pense em uma escada com degraus sempre do mesmo tamanho: a altura de onde você começa é o valor inicial, e o tamanho de cada degrau é a taxa de variação."
    ],
    "caixas": [
      { "tipo": "definicao", "titulo": "Taxa de variação", "texto": "É o quanto a grandeza muda quando a outra aumenta uma unidade. Na função afim, ela é sempre a mesma." },
      { "tipo": "dica", "titulo": "Monte uma tabela", "texto": "Antes de usar fórmulas, faça uma tabela com alguns valores. Fica fácil perceber o padrão de crescimento." }
    ]
  }`,
  formulas: String.raw`{
    "titulo": "Escrevendo a ideia em linguagem matemática",
    "paragrafos": ["Agora que você entendeu a parte fixa e a parte que varia, podemos escrever tudo em uma única fórmula, chamada lei de formação."],
    "formulas": [
      { "latex": "f(x) = ax + b", "explicacao": "$a$ é a taxa de variação (quanto cresce por unidade), $b$ é o valor inicial e $x$ é a quantidade que varia." },
      { "latex": "x = -\frac{b}{a}", "explicacao": "Raiz da função: o valor de $x$ em que $f(x) = 0$, ou seja, onde a reta corta o eixo $x$." }
    ],
    "caixas": [{ "tipo": "atencao", "titulo": "Cuidado com a ordem", "texto": "Em $f(x) = 3 - 2x$, a taxa de variação é $-2$, e não $3$. O coeficiente $a$ é sempre o número que multiplica $x$." }]
  }`,
  aplicacoes: String.raw`{
    "titulo": "Colocando em prática",
    "paragrafos": ["Veja como usar a lei de formação para resolver problemas. Clique para ver cada passo da resolução."],
    "exemplos": [
      { "enunciado": "Um táxi cobra R$ 5,00 de bandeirada e R$ 2,50 por km. Quanto custa uma corrida de 10 km?", "passos": ["Lei de formação: $f(x) = 2{,}5x + 5$", "Substitua $x$ por 10: $f(10) = 2{,}5 \cdot 10 + 5$", "Calcule: $f(10) = 25 + 5 = 30$"], "resposta": "R$ 30,00" },
      { "enunciado": "Qual é a raiz de $f(x) = 3x - 6$?", "passos": ["Faça $f(x) = 0$: $3x - 6 = 0$", "Some 6 dos dois lados: $3x = 6$", "Divida por 3: $x = 2$"], "resposta": "$x = 2$" }
    ],
    "caixas": [{ "tipo": "dica", "titulo": "Confira a resposta", "texto": "Substitua o resultado na função. Se a conta fechar, a resposta está certa." }]
  }`,
  pratica: String.raw`{
    "titulo": "Hora de praticar",
    "paragrafos": ["Tente resolver no caderno antes de abrir a resposta."],
    "exercicios": [
      { "enunciado": "Para $f(x) = -2x + 8$, calcule $f(3)$.", "resposta": "$f(3) = 2$", "dica": "Troque o $x$ por 3." },
      { "enunciado": "Qual é a raiz de $g(x) = 4x + 2$?", "resposta": "$x = -\frac{1}{2}$", "dica": "Iguale a função a zero." },
      { "enunciado": "Um plano de celular custa R$ 20,00 fixos mais R$ 0,50 por minuto. Quanto custa falar 40 minutos?", "resposta": "R$ 40,00", "dica": "Monte $f(x) = 0{,}5x + 20$." }
    ]
  }`,
};

const VISUALIZACOES = `{ "visualizacoes": [
  { "tipo": "funcao", "titulo": "Mexa nos coeficientes", "explicacao": "Arraste os controles e veja: a muda a inclinação da reta e b move a reta para cima ou para baixo.", "secao": "formulas",
    "params": { "expressao": "a*x + b", "parametros": [ { "nome": "a", "rotulo": "a (taxa de variação)", "min": -5, "max": 5, "passo": 0.5, "valor": 2 }, { "nome": "b", "rotulo": "b (valor inicial)", "min": -10, "max": 10, "passo": 1, "valor": 1 } ], "x_min": -10, "x_max": 10 } },
  { "tipo": "barras", "titulo": "Preço da corrida por distância", "explicacao": "Cada barra mostra o preço para uma distância. Repare que o aumento é sempre igual.", "secao": "teoria",
    "params": { "rotulos": ["0 km", "2 km", "4 km", "6 km", "8 km"], "valores": [5, 10, 15, 20, 25], "unidade": "R$" } }
] }`;

const JOGOS = String.raw`{
  "quiz": [
    { "pergunta": "Em $f(x) = 3x + 2$, qual é a taxa de variação?", "alternativas": ["2", "3", "5", "x"], "correta": 1, "explicacao": "A taxa de variação é o número que multiplica $x$: 3." },
    { "pergunta": "Qual é o valor inicial de $f(x) = -x + 7$?", "alternativas": ["-1", "1", "7", "-7"], "correta": 2, "explicacao": "O valor inicial é o termo independente, $b = 7$." },
    { "pergunta": "Se $a > 0$, a função afim é:", "alternativas": ["crescente", "decrescente", "constante", "não existe"], "correta": 0, "explicacao": "Com taxa positiva, a função cresce." },
    { "pergunta": "Qual é a raiz de $f(x) = 2x - 8$?", "alternativas": ["-4", "2", "4", "8"], "correta": 2, "explicacao": "$2x - 8 = 0 \Rightarrow x = 4$." },
    { "pergunta": "O gráfico de uma função afim é:", "alternativas": ["uma parábola", "uma reta", "um círculo", "uma curva em S"], "correta": 1, "explicacao": "Toda função afim tem gráfico em forma de reta." }
  ],
  "verdadeiro_falso": [
    { "afirmacao": "Em $f(x) = 5x$, o valor inicial é zero.", "verdadeiro": true, "explicacao": "Não há termo independente, então $b = 0$." },
    { "afirmacao": "Se $a < 0$, a reta sobe da esquerda para a direita.", "verdadeiro": false, "explicacao": "Com $a < 0$ a função é decrescente: a reta desce." },
    { "afirmacao": "A raiz é o ponto onde a reta corta o eixo $x$.", "verdadeiro": true, "explicacao": "Na raiz, $f(x) = 0$." },
    { "afirmacao": "Em $f(x) = 4 - 3x$, a taxa de variação é 4.", "verdadeiro": false, "explicacao": "A taxa é o número que multiplica $x$: $-3$." }
  ],
  "pares": [
    { "termo": "$a$", "significado": "taxa de variação" },
    { "termo": "$b$", "significado": "valor inicial" },
    { "termo": "$f(x) = 0$", "significado": "raiz da função" },
    { "termo": "$a > 0$", "significado": "função crescente" }
  ],
  "desafios": [
    { "pergunta": "Calcule $f(4)$ para $f(x) = 3x - 2$.", "resposta": 10, "tolerancia": 0, "dica": "Troque $x$ por 4." },
    { "pergunta": "Um táxi cobra R$ 4,00 fixos e R$ 3,00 por km. Quanto custa uma corrida de 7 km?", "resposta": 25, "tolerancia": 0, "dica": "Monte $f(x) = 3x + 4$." }
  ]
}`;

/** JSON de exemplo já interpretado (com o mesmo reparo de LaTeX do cliente real). */
const ler = (texto) => JSON.parse(repararLatex(texto));

// ---------------------------------------------------------------------------
// Outras matérias. História do 7º ano tem uma aula de exemplo escrita à mão
// (só fatos consolidados); as demais recebem um plano genérico montado a partir
// do próprio pedido (etapas e habilidades da lista oficial que veio no prompt).
// ---------------------------------------------------------------------------
const HISTORIA_VISAO = {
  tema: 'Grandes navegações',
  resumo: 'Entre os séculos XV e XVI, navegadores europeus, sobretudo portugueses e espanhóis, abriram rotas pelo Atlântico, pelo Índico e pelo Pacífico. Essas viagens ligaram a Europa, a África, a Ásia e a América e transformaram o comércio, a política e a vida dos povos que já habitavam essas terras.',
  conceitos_chave: ['Rotas comerciais e especiarias', 'Expansão marítima portuguesa e espanhola', 'Contato entre povos de quatro continentes', 'Interesses econômicos e religiosos'],
  prerequisitos: ['Noção de século e de linha do tempo', 'Leitura de mapa-múndi'],
  fontes: [
    { tipo: 'documento', descricao: 'Trechos da carta de Pero Vaz de Caminha ao rei D. Manuel I sobre a chegada da frota de Cabral', referencia: 'Pero Vaz de Caminha, Carta a D. Manuel I, 1500' },
    { tipo: 'mapa', descricao: 'Mapa-múndi atual para traçar as rotas de Dias, Colombo, Vasco da Gama e Cabral', referencia: '' },
  ],
  aplicacoes_reais: ['Origem de produtos que usamos até hoje (pimenta, canela, cravo)', 'Formação do território e da população do Brasil'],
  erros_comuns: ['Achar que as terras estavam vazias antes da chegada dos europeus', 'Ver as navegações só do ponto de vista europeu'],
  curiosidade: 'Africanos, árabes, indianos e chineses já navegavam e comerciavam pelo Oceano Índico muito antes da chegada de Vasco da Gama.',
};

const HISTORIA_PLANO = {
  titulo: 'Grandes navegações: rotas, encontros e conflitos',
  duracao: '2 aulas de 50 minutos',
  habilidades_bncc: [{ codigo: 'EF07HI02' }, { codigo: 'EF07HI06' }],
  objetivos: [
    'Localizar no mapa as principais rotas das navegações portuguesas e espanholas dos séculos XV e XVI',
    'Relacionar a busca por especiarias e metais preciosos aos interesses das monarquias europeias',
    'Comparar as navegações no Atlântico e no Pacífico',
    'Reconhecer que povos da América, da África e da Ásia já tinham suas próprias sociedades e rotas',
  ],
  conhecimentos_previos: ['Linha do tempo e séculos', 'Continentes e oceanos no mapa-múndi'],
  recursos: ['Mapa-múndi impresso ou projetado', 'Trechos da carta de Pero Vaz de Caminha', 'Linha do tempo no quadro'],
  etapas: [
    { nome: 'Problematização', duracao: '10 min', descricao: 'Pergunta inicial: de onde vêm a pimenta e a canela da cozinha? Os alunos levantam hipóteses sobre como esses produtos chegavam à Europa há 500 anos.' },
    { nome: 'Contextualização', duracao: '25 min', descricao: 'Linha do tempo no quadro: Bartolomeu Dias contorna o Cabo da Boa Esperança (1488), Colombo chega à América (1492), Vasco da Gama chega à Índia (1498) e a frota de Cabral chega ao Brasil (1500).' },
    { nome: 'Análise de fontes históricas', duracao: '25 min', descricao: 'Em grupos, leitura de trechos da carta de Caminha: quem escreve, para quem, o que descreve e o que deixa de fora sobre os povos indígenas.' },
    { nome: 'Atividade e debate', duracao: '30 min', descricao: 'Os grupos traçam as rotas no mapa e debatem: as navegações foram "descobrimento" ou encontro entre povos? Cada grupo apresenta um argumento.' },
    { nome: 'Fechamento', duracao: '10 min', descricao: 'Síntese coletiva das causas e consequências das navegações e tarefa de casa.' },
  ],
  avaliacao: 'Participação no debate, mapa com as rotas e registro escrito da análise da carta.',
  tarefa_casa: 'Escrever um parágrafo sobre as navegações do ponto de vista de um povo que já vivia na América, na África ou na Ásia.',
  adaptacoes: 'Mapa com as rotas já pontilhadas e glossário com palavras como especiaria, caravela e monarquia.',
};

const marca = (texto, nome) => texto.match(new RegExp(`\\[${nome}:(\\w+)\\]`))?.[1] || null;
const assuntoDoPedido = (texto) => texto.match(/Assunto: (.+?)\.\n/)?.[1]?.trim() || 'o tema da aula';
const serieDoPedido = (texto) => texto.match(/Etapa e série: (\d)/)?.[1] || null;

/** Códigos BNCC que o próprio pedido oferece: os escolhidos pelo professor ou os da lista oficial. */
function codigosDoPedido(texto, n = 3) {
  const escolhidos = texto.match(/use as habilidades escolhidas pelo professor: ([^\n]+)\./)?.[1];
  if (escolhidos) return escolhidos.split(/,\s*/).slice(0, n);
  return [...texto.matchAll(/^(E[FM][0-9A-Z]{6,8}):/gm)].map((m) => m[1]).slice(0, n);
}

const etapasDoPedido = (texto) => [...(texto.match(/com estes nomes: (.+)\./)?.[1] || '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);

function visaoGenerica(texto) {
  const assunto = assuntoDoPedido(texto);
  return {
    tema: assunto,
    resumo: `Visão geral de exemplo sobre ${assunto} (modo demonstração, sem IA). Gere com uma chave de API para ter o conteúdo real.`,
    conceitos_chave: [`Ideia central de ${assunto}`, 'Vocabulário do tema', 'Relação com o cotidiano dos alunos'],
    prerequisitos: ['Conteúdos da série anterior ligados ao tema'],
    aplicacoes_reais: ['Situações do dia a dia ligadas ao tema'],
    erros_comuns: ['Confundir os conceitos principais'],
    curiosidade: '',
  };
}

function planoGenerico(texto) {
  const assunto = assuntoDoPedido(texto);
  const nomes = etapasDoPedido(texto);
  const etapas = (nomes.length ? nomes : ['Introdução', 'Desenvolvimento', 'Prática', 'Fechamento']).map((nome, i, todas) => ({
    nome,
    duracao: i === 0 || i === todas.length - 1 ? '10 min' : `${Math.round(80 / Math.max(todas.length - 2, 1))} min`,
    descricao: i === 0
      ? `Pergunta motivadora sobre ${assunto}: os alunos contam o que já sabem.`
      : i === todas.length - 1
        ? 'Síntese coletiva das ideias principais e tarefa de casa.'
        : `${nome}: o professor conduz a atividade sobre ${assunto} e os alunos registram no caderno.`,
  }));
  return {
    titulo: assunto.charAt(0).toUpperCase() + assunto.slice(1),
    duracao: '2 aulas de 50 minutos',
    habilidades_bncc: [...codigosDoPedido(texto), 'EF00XX00'].map((codigo) => ({ codigo })),
    objetivos: [`Compreender as ideias principais de ${assunto}`, `Relacionar ${assunto} ao cotidiano`, 'Registrar e comunicar o que aprendeu'],
    conhecimentos_previos: ['Conteúdos anteriores ligados ao tema'],
    recursos: ['Quadro', 'Caderno', 'Projetor (opcional)'],
    etapas,
    avaliacao: 'Observação da participação e do registro no caderno.',
    tarefa_casa: `Pesquisar um exemplo de ${assunto} no dia a dia.`,
    adaptacoes: 'Roteiro com perguntas guiadas e apoio visual para quem precisar.',
  };
}

function sequenciaGenerica(texto) {
  const conteudos = (texto.match(/Conteúdos do período \(informados pelo professor\): """([\s\S]*?)"""/)?.[1] || 'Conteúdos do período')
    .split(/[\n;,]+/).map((c) => c.trim()).filter(Boolean).slice(0, 3);
  const itens = conteudos.flatMap((c) => [
    { assunto: c, objetivo: `Conhecer as ideias principais de ${c}`, observacoes: 'Partir do que a turma já sabe.' },
    { assunto: `${c}: prática`, objetivo: `Aplicar o que foi visto sobre ${c}`, observacoes: 'Retomar a aula anterior.' },
  ]);
  itens.push({ assunto: 'Revisão e avaliação', objetivo: 'Consolidar os conteúdos do período', observacoes: 'Atividade com todos os temas.' });
  return { titulo: `Sequência: ${conteudos.join(', ')}`, itens: itens.map((i, k) => ({ ordem: k + 1, ...i })) };
}

function planejamentoGenerico(texto) {
  const conteudos = (texto.match(/Conteúdos do período \(informados pelo professor\): """([\s\S]*?)"""/)?.[1] || 'Conteúdos do período')
    .split(/[\n;,]+/).map((c) => c.trim()).filter(Boolean).slice(0, 4);
  return {
    ementa: `Estudo de ${conteudos.join(', ')} (planejamento de exemplo do modo demonstração).`,
    habilidades: [...codigosDoPedido(texto, 4), 'EF00XX00'].map((codigo) => ({ codigo })),
    objetivos: conteudos.flatMap((c) => [`Compreender ${c}.`, `Relacionar ${c} ao cotidiano.`]).concat(['Comunicar o que aprendeu por escrito e oralmente.']),
    conteudos: conteudos.map((c) => ({ tema: c, topicos: ['Conceitos principais', 'Exemplos', 'Atividades'] })),
    competencias_gerais: [1, 2, 4],
    avaliacao: ['Atividade escrita', 'Participação nas discussões', 'Trabalho em grupo'],
    recuperacao: 'Retomada dos conteúdos com dificuldade seguida de nova atividade avaliativa.',
  };
}

/** Planejamento anual de exemplo: os conteúdos do professor em 4 bimestres e habilidades da lista do pedido. */
function planejamentoAnualGenerico(texto) {
  const conteudos = (texto.match(/Conteúdos do ano \(informados pelo professor\): """([\s\S]*?)"""/)?.[1] || 'Conteúdos do ano')
    .split(/[\n;,]+/).map((c) => c.trim()).filter(Boolean);
  const codigos = codigosDoPedido(texto, 12);
  const grupo = (i) => conteudos.filter((_, k) => k % 4 === i);
  return {
    ementa: `Estudo de ${conteudos.slice(0, 6).join(', ')} ao longo do ano (planejamento de exemplo do modo demonstração).`,
    bimestres: [0, 1, 2, 3].map((i) => {
      const temas = grupo(i).length ? grupo(i) : [`Revisão e aprofundamento ${i + 1}`];
      return {
        bimestre: i + 1,
        // um código repetido e um inventado: a conferência por código tira os dois
        habilidades: [...codigos.slice(i * 3, i * 3 + 3), ...(i === 1 ? [codigos[0], 'EF00XX00'] : [])].filter(Boolean).map((codigo) => ({ codigo })),
        objetivos: temas.flatMap((c) => [`Compreender ${c}.`, `Aplicar ${c} em situações do cotidiano.`]),
        conteudos: temas.map((c) => ({ tema: c, topicos: ['Conceitos principais', 'Exemplos', 'Atividades'] })),
      };
    }),
    competencias_gerais: [1, 2, 4, 7],
    avaliacao: ['Avaliação escrita por bimestre', 'Trabalhos em grupo', 'Participação e registros'],
    recuperacao: 'Recuperação contínua ao fim de cada bimestre, com nova atividade avaliativa.',
  };
}

export function respostaSimulada(tarefa, usuario) {
  const texto = String(usuario);
  if (tarefa === 'planejamento-anual') return JSON.stringify(planejamentoAnualGenerico(texto));
  // revisão factual simulada: aponta o erro clássico "população cresce no século XIV" (havia queda, com a Peste Negra)
  if (tarefa === 'corrigir-discursivas') {
    // simulado: resposta com menos de 20 caracteres "atende em parte"; o trecho é o começo da resposta
    const respostas = JSON.parse(texto.match(/Respostas dos alunos: (\[.*\])/)?.[1] || '[]');
    const ids = [...texto.matchAll(/^- "(\w+)":/gm)].map((m) => m[1]);
    return JSON.stringify({ correcoes: respostas.map((r) => ({
      id: r.id,
      criterios: ids.map((id, i) => ({ id, nivel: r.texto.length < 20 && i > 0 ? 0.5 : 1, justificativa: 'Exemplo de justificativa (IA simulada).', trecho: r.texto.slice(0, 40) })),
    })) });
  }
  if (tarefa === 'corrigir-redacao') {
    const segunda = /Segunda opinião/.test(texto);
    return JSON.stringify({
      competencias: [160, 120, 120, 160, segunda ? 200 : 120].map((nivel, i) => ({ numero: i + 1, nivel, justificativa: 'Exemplo de justificativa (IA simulada).', trecho: '' })),
      possivel_zero: '',
    });
  }
  if (tarefa === 'revisao-factual') {
    const slides = JSON.parse(texto.match(/Slides: (\[[\s\S]*?\])\n/)?.[1] || '[]');
    const achados = slides.filter((s) => /s[eé]culo XIV/i.test(s.texto) && /popula[cç][aã]o (?:cresce|aumenta)/i.test(s.texto))
      .map((s) => ({ slide: s.slide, trecho: 'população cresce', problema: 'No século XIV a população europeia caiu muito (fome e Peste Negra).', correcao: 'Diga que a população caiu no século XIV e voltou a crescer a partir do século XV.' }));
    return JSON.stringify({ achados });
  }
  const materia = marca(texto, 'materia') || 'matematica';
  const exemplo = respostaDaMateria(materia, tarefa, texto); // Ciências e Língua Portuguesa
  if (exemplo) return exemplo;
  // os exemplos de Matemática prontos são do Ensino Médio; o Fundamental usa o genérico
  if (materia !== 'matematica' || Number(serieDoPedido(texto)) >= 6) {
    const historia7 = materia === 'historia' && serieDoPedido(texto) === '7' && /navega/i.test(assuntoDoPedido(texto));
    if (tarefa === 'visao') return JSON.stringify(historia7 ? HISTORIA_VISAO : visaoGenerica(texto));
    if (tarefa === 'plano') return JSON.stringify(historia7 ? HISTORIA_PLANO : planoGenerico(texto));
    if (tarefa === 'sequencia') return JSON.stringify(sequenciaGenerica(texto));
    if (tarefa === 'planejamento') return JSON.stringify(planejamentoGenerico(texto));
  }
  switch (tarefa) {
    case 'visao':
      return VISAO;
    case 'plano':
      return PLANO;
    case 'material':
      return MATERIAL;
    case 'formatar': {
      const secao = texto.match(/\[secao:(\w+)\]/)?.[1];
      const slides = ler(SLIDES).slides.filter((s) => s.secao === secao);
      return JSON.stringify({ slides });
    }
    case 'prova-multipla':
    case 'prova-discursiva': {
      const tipo = tarefa.slice('prova-'.length);
      return JSON.stringify({ questoes: ler(PROVA).questoes.filter((q) => q.tipo === tipo) });
    }
    case 'resolver':
      return RESOLVER;
    case 'artigo': {
      const secao = texto.match(/\[secao:(\w+)\]/)?.[1];
      return ARTIGOS[secao] || '{"paragrafos": ["Texto de exemplo."]}';
    }
    case 'visualizacoes':
      return VISUALIZACOES;
    case 'sequencia':
      return JSON.stringify({
        titulo: 'Funções no 1º bimestre',
        itens: [
          { ordem: 1, assunto: 'Conceito de função', objetivo: 'Reconhecer relações de dependência entre grandezas', observacoes: 'Partir de tabelas do cotidiano.' },
          { ordem: 2, assunto: 'Função afim', objetivo: 'Identificar valor inicial e taxa de variação', observacoes: 'Retomar as tabelas da aula 1.' },
          { ordem: 3, assunto: 'Gráfico da função afim', objetivo: 'Construir e interpretar o gráfico', observacoes: 'Usar os exemplos da aula 2.' },
          { ordem: 4, assunto: 'Revisão e avaliação', objetivo: 'Consolidar o conteúdo', observacoes: 'Exercícios mistos.' },
        ],
      });
    case 'planejamento':
      return JSON.stringify({
        ementa: 'Funções: conceito, função afim e sua representação gráfica em situações do cotidiano.',
        habilidades: [{ codigo: 'EM13MAT302' }, { codigo: 'EM13MAT401' }, { codigo: 'EM13MAT501' }, { codigo: 'EM13MAT999' }],
        objetivos: ['Reconhecer relações de dependência entre grandezas.', 'Identificar o valor inicial e a taxa de variação de uma função afim.', 'Construir o gráfico de uma função afim a partir de uma tabela.', 'Resolver problemas do cotidiano modelados por funções afins.', 'Interpretar o coeficiente angular como taxa de variação.', 'Comparar situações proporcionais e não proporcionais.'],
        conteudos: [
          { tema: 'Funções', topicos: ['Noção de função', 'Domínio, contradomínio e imagem', 'Representações: tabela, lei e gráfico'] },
          { tema: 'Função afim', topicos: ['Lei de formação f(x) = ax + b', 'Coeficientes angular e linear', 'Gráfico da função afim', 'Zero da função', 'Crescimento e decrescimento'] },
        ],
        competencias_gerais: [1, 2, 4, 7, 12],
        avaliacao: ['Prova escrita com questões contextualizadas', 'Lista de exercícios em duplas', 'Atividade com tabelas e gráficos'],
        recuperacao: 'Retomada dos conteúdos com dificuldade seguida de nova atividade avaliativa.',
      });
    case 'regerar-slide':
      return String.raw`{ "slide": { "tipo": "conteudo", "titulo": "Lei de formação (nova versão)", "topicos": ["$a$: quanto cresce a cada unidade", "$b$: onde a reta começa"], "formula": "f(x) = ax + b", "notas": "Peça um exemplo à turma." } }`;
    case 'regerar-questao':
      return String.raw`{ "questao": { "tipo": "multipla", "nivel": "fácil", "enunciado": "Se $f(x) = 4x - 1$, quanto vale $f(2)$?", "alternativas": ["5", "7", "8", "9", "3"], "resposta": "B", "resolucao": ["$f(2) = 4 \cdot 2 - 1 = 7$"] } }`;
    case 'jogos':
      return JOGOS;
    case 'comparar': {
      const numeros = [...texto.matchAll(/"numero":(\d+)/g)].map((m) => Number(m[1]));
      return JSON.stringify({ comparacoes: numeros.map((numero) => ({ numero, equivalentes: true })) });
    }
    default:
      return '{}';
  }
}
