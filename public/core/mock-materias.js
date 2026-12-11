// Respostas de exemplo (modo demonstração, sem IA) das matérias com slides, avaliação e aula interativa
// liberados fora da Matemática: Ciências e Língua Portuguesa. Textos curtos, sem fatos que exijam fonte.
// O 2º modelo simulado diverge de propósito em uma questão, para mostrar o aviso "revisar".

const CIENCIAS = {
  slides: {
    introducao: [
      { tipo: 'conteudo', titulo: 'Por que o navio flutua e o parafuso afunda?', topicos: ['Um navio é feito de aço', 'Um parafuso de aço afunda', 'O que muda entre os dois?'], destaque: 'Flutuar depende da densidade, não só do material.', notas: 'Deixe a turma levantar hipóteses antes de explicar.' },
    ],
    teoria: [
      { tipo: 'conteudo', titulo: 'O que é densidade?', topicos: ['Densidade relaciona massa e volume', 'Quanto mais massa em um mesmo volume, mais denso', 'Unidade no SI: kg/m³ (também se usa g/cm³)'], destaque: 'Densidade = massa ÷ volume', notas: 'Mostre dois frascos de mesmo tamanho, um com água e outro com óleo.' },
      { tipo: 'conteudo', titulo: 'Flutua ou afunda?', topicos: ['Menos denso que o líquido: flutua', 'Mais denso que o líquido: afunda', 'Água pura: cerca de 1 g/cm³'], destaque: 'Compare sempre com a densidade do líquido.', notas: 'Peça previsões para objetos da sala.' },
    ],
    aplicacoes: [
      { tipo: 'exemplo', titulo: 'Experimento: o ovo e a água salgada', enunciado: 'Pergunta: o sal muda o que acontece com o ovo? Materiais: 2 copos transparentes, água, sal de cozinha, 1 ovo, colher.', passos: ['Encha os dois copos com água e coloque o ovo no primeiro: observe', 'No segundo copo, dissolva 6 colheres de sal na água', 'Coloque o ovo no segundo copo: observe', 'Compare os dois resultados'], resposta: 'No copo sem sal o ovo afunda; com muito sal ele flutua, porque a água salgada fica mais densa que o ovo.', notas: 'Atividade segura: nenhum material de risco. Peça que registrem o que observaram.' },
    ],
    pratica: [
      { tipo: 'exercicio', titulo: 'Calcule a densidade', enunciado: 'Um bloco tem massa de 200 g e volume de 100 cm³. Qual é a sua densidade, com a unidade?', resposta: '2 g/cm³', notas: 'Lembre da unidade na resposta.' },
      { tipo: 'exercicio', titulo: 'Vai flutuar?', enunciado: 'Um objeto de densidade 0,8 g/cm³ é colocado na água (1 g/cm³). Ele flutua ou afunda? Explique.', resposta: 'Flutua, porque é menos denso que a água.', notas: 'Peça que justifiquem comparando as densidades.' },
    ],
  },
  artigos: {
    introducao: { titulo: 'O mistério do navio que flutua', paragrafos: ['Um navio de aço pesa milhares de toneladas e mesmo assim flutua. Já um simples parafuso de aço afunda assim que cai na água.', 'A explicação está em uma grandeza que usamos o tempo todo sem perceber: a densidade.'], caixas: [{ tipo: 'curiosidade', titulo: 'Você sabia?', texto: 'O navio tem muito ar dentro do casco, por isso sua densidade média é menor que a da água.' }] },
    teoria: { titulo: 'Densidade: quanta massa cabe em cada volume', paragrafos: ['Densidade é a relação entre a massa de um material e o volume que ele ocupa. Dois blocos do mesmo tamanho podem ter massas bem diferentes.', 'Na água, vale a regra: o que é menos denso que ela flutua; o que é mais denso, afunda.', 'No Sistema Internacional, a densidade é medida em kg/m³. No dia a dia, é comum ver g/cm³.'], caixas: [{ tipo: 'definicao', titulo: 'Densidade', texto: 'Massa dividida pelo volume do material, em kg/m³ ou g/cm³.' }, { tipo: 'dica', titulo: 'Confira a unidade', texto: 'Sempre escreva a unidade junto com o número: 2 g/cm³ não é o mesmo que 2 kg/m³.' }] },
    aplicacoes: { titulo: 'Experimento: o ovo na água salgada', paragrafos: ['Vamos testar na prática como a densidade da água muda o que acontece com um ovo.'], exemplos: [{ enunciado: 'O sal muda o que acontece com o ovo? Materiais: 2 copos, água, sal, 1 ovo, colher.', passos: ['Coloque o ovo no copo com água pura e observe', 'Dissolva bastante sal no segundo copo', 'Coloque o ovo no segundo copo e compare'], resposta: 'Com bastante sal o ovo flutua, pois a água salgada é mais densa que o ovo.' }], caixas: [{ tipo: 'atencao', titulo: 'Cuidado', texto: 'Não prove a água do experimento e lave as mãos ao terminar.' }] },
    pratica: { titulo: 'Hora de praticar', paragrafos: ['Tente resolver no caderno antes de abrir a resposta.'], exercicios: [{ enunciado: 'Um bloco tem massa de 200 g e volume de 100 cm³. Qual é a sua densidade?', resposta: '2 g/cm³', dica: 'Divida a massa pelo volume.' }, { enunciado: 'Um objeto de densidade 0,8 g/cm³ flutua ou afunda na água?', resposta: 'Flutua, pois é menos denso que a água (1 g/cm³).', dica: 'Compare com a densidade da água.' }] },
  },
  questoes: [
    { numero: 1, tipo: 'multipla', nivel: 'fácil', enunciado: 'Um bloco tem massa de 200 g e volume de 100 cm³. Qual é a sua densidade?', alternativas: ['0,5 g/cm³', '1 g/cm³', '2 g/cm³', '20 g/cm³', '200 g/cm³'], resposta: 'C', resolucao: ['densidade = massa ÷ volume', '200 g ÷ 100 cm³ = 2 g/cm³'] },
    { numero: 2, tipo: 'multipla', nivel: 'fácil', enunciado: 'A água pura tem densidade de cerca de 1 g/cm³. Qual material flutua nela?', alternativas: ['Óleo (0,9 g/cm³)', 'Ferro (7,9 g/cm³)', 'Vidro (2,5 g/cm³)', 'Cobre (8,9 g/cm³)', 'Pedra (2,7 g/cm³)'], resposta: 'A', resolucao: ['Flutua o que tem densidade menor que a da água.', '0,9 g/cm³ < 1 g/cm³'] },
    { numero: 3, tipo: 'multipla', nivel: 'médio', enunciado: 'Qual é a unidade de densidade no Sistema Internacional de Unidades?', alternativas: ['kg/m³', 'm³/kg', 'kg·m', 'N/m²', 'kg/s'], resposta: 'A', resolucao: ['Massa em kg dividida por volume em m³ dá kg/m³.'] },
    { numero: 4, tipo: 'multipla', nivel: 'médio', enunciado: 'Um corpo afunda na água quando a sua densidade é:', alternativas: ['menor que a da água', 'igual à da água', 'maior que a da água', 'igual a zero', 'negativa'], resposta: 'C', resolucao: ['Mais denso que o líquido: afunda.'] },
    { numero: 5, tipo: 'discursiva', nivel: 'médio', enunciado: 'Calcule a densidade de um objeto de 450 g que ocupa 150 cm³. Dê a resposta com a unidade.', alternativas: [], resposta: '3 g/cm³', resolucao: ['450 g ÷ 150 cm³ = 3 g/cm³'] },
    { numero: 6, tipo: 'discursiva', nivel: 'difícil', enunciado: 'A densidade da água é 1 kg/L. Qual é a massa de 2 L de água? Dê a resposta com a unidade.', alternativas: [], resposta: '2 kg', resolucao: ['massa = densidade × volume = 1 kg/L × 2 L = 2 kg'] },
  ],
  // errado de propósito na 3: o aviso "revisar" aparece; na 5 e 6 diz o mesmo valor em outra unidade
  resolver: [[1, 'C'], [2, 'A'], [3, 'B'], [4, 'C'], [5, '3000 kg/m³'], [6, '2000 g']],
  jogos: {
    quiz: [
      { pergunta: 'Densidade é a relação entre:', alternativas: ['massa e volume', 'peso e altura', 'tempo e distância', 'força e área'], correta: 0, explicacao: 'Densidade é massa dividida por volume.' },
      { pergunta: 'Um objeto de densidade 0,5 g/cm³ na água (1 g/cm³):', alternativas: ['afunda', 'flutua', 'derrete', 'evapora'], correta: 1, explicacao: 'Menos denso que a água: flutua.' },
      { pergunta: 'Qual é a unidade de densidade no SI?', alternativas: ['kg/m³', 'm/s', 'N', 'kg'], correta: 0, explicacao: 'Massa em kg e volume em m³.' },
      { pergunta: 'O ovo flutua na água com bastante sal porque:', alternativas: ['o ovo fica mais leve', 'a água salgada fica mais densa', 'o sal derrete o ovo', 'a água esquenta'], correta: 1, explicacao: 'A água salgada é mais densa que o ovo.' },
      { pergunta: 'Dois blocos do mesmo volume têm densidades diferentes. O mais denso tem:', alternativas: ['mais massa', 'menos massa', 'a mesma massa', 'nenhuma massa'], correta: 0, explicacao: 'Mesmo volume e maior densidade significam mais massa.' },
    ],
    verdadeiro_falso: [
      { afirmacao: 'Um objeto menos denso que a água flutua nela.', verdadeiro: true, explicacao: 'É a regra da flutuação.' },
      { afirmacao: 'Densidade e massa são a mesma grandeza.', verdadeiro: false, explicacao: 'Densidade relaciona massa e volume.' },
      { afirmacao: 'Podemos escrever a densidade sem unidade.', verdadeiro: false, explicacao: 'Toda grandeza precisa de unidade.' },
      { afirmacao: 'Sal dissolvido deixa a água mais densa.', verdadeiro: true, explicacao: 'Há mais massa no mesmo volume.' },
    ],
    pares: [
      { termo: 'Densidade', significado: 'massa dividida pelo volume' },
      { termo: 'kg/m³', significado: 'unidade de densidade no SI' },
      { termo: 'Flutua', significado: 'menos denso que o líquido' },
      { termo: 'Afunda', significado: 'mais denso que o líquido' },
    ],
    desafios: [],
  },
};

const PORTUGUES = {
  slides: {
    introducao: [
      { tipo: 'conteudo', titulo: 'Texto-base: a feira do bairro', topicos: ['Texto criado para esta aula.', 'Na feira do bairro, seu Nilo vende laranjas há muitos anos.', 'Todo sábado, ele separa as mais doces para os clientes antigos.', 'E conta histórias de quando o bairro ainda era só mato.'], notas: 'Leia em voz alta e peça que sublinhem o que chamou a atenção.' },
      { tipo: 'conteudo', titulo: 'Antes de interpretar', topicos: ['Quem fala no texto?', 'Onde e quando acontece a cena?', 'Que gênero é este texto?'], destaque: 'Leia duas vezes antes de responder.', notas: 'Registre as hipóteses da turma no quadro.' },
    ],
    teoria: [
      { tipo: 'conteudo', titulo: 'O que o texto diz?', topicos: ['O que seu Nilo vende? Laranjas.', 'O que ele faz todo sábado? Separa as mais doces para os clientes antigos.', 'O que ele conta? Histórias do bairro antigo.'], destaque: 'A resposta está no texto: volte a ele para conferir.', notas: 'Peça que mostrem o trecho que comprova a resposta.' },
      { tipo: 'conteudo', titulo: 'O que o texto sugere?', topicos: ['Por que guardar as laranjas mais doces?', 'O que mostra o vínculo com os clientes antigos?', 'Que imagem do bairro o texto cria?'], destaque: 'Inferir é concluir a partir de pistas do texto.', notas: 'Aceite respostas diferentes desde que justificadas pelo texto.' },
    ],
    aplicacoes: [
      { tipo: 'exemplo', titulo: 'Análise: os verbos do texto', enunciado: 'No trecho "ele separa as mais doces e conta histórias", que tempo verbal predomina e que efeito produz?', passos: ['Identifique os verbos: separa, conta', 'Observe o tempo: presente do indicativo', 'Efeito: mostra um hábito que se repete todo sábado'], resposta: 'Presente do indicativo, indicando ação habitual.', notas: 'Compare com "separou" e "contou" e veja como muda o sentido.' },
    ],
    pratica: [
      { tipo: 'exercicio', titulo: 'Escreva você', enunciado: 'Escreva um parágrafo de cinco linhas descrevendo uma pessoa que trabalha perto da sua casa, usando verbos no presente.', resposta: 'Critérios: descreve a pessoa, usa verbos no presente, organiza as ideias em um parágrafo.', notas: 'Faça a revisão em duplas usando os critérios.' },
    ],
  },
  artigos: {
    introducao: { titulo: 'Um texto para ler com atenção', paragrafos: ['Texto criado para esta aula: "Na feira do bairro, seu Nilo vende laranjas há muitos anos. Todo sábado, ele separa as mais doces para os clientes antigos e conta histórias de quando o bairro ainda era só mato."', 'Antes de responder qualquer pergunta, leia o texto duas vezes e sublinhe o que chamou a sua atenção.'], caixas: [{ tipo: 'curiosidade', titulo: 'Você sabia?', texto: 'Textos curtos como este costumam ser crônicas: falam de cenas simples do cotidiano.' }] },
    teoria: { titulo: 'Compreender e interpretar', paragrafos: ['Há perguntas cuja resposta está escrita no texto, como "o que seu Nilo vende?". Outras pedem que você conclua a partir de pistas, como "por que ele guarda as laranjas mais doces?".', 'Em ambos os casos, volte ao texto e use um trecho para justificar a sua resposta.'], caixas: [{ tipo: 'definicao', titulo: 'Inferência', texto: 'Conclusão tirada a partir das pistas que o texto oferece.' }, { tipo: 'dica', titulo: 'Justifique', texto: 'Copie o trecho que comprova a sua resposta.' }] },
    aplicacoes: { titulo: 'Como a língua cria sentido', paragrafos: ['Observe como as escolhas de palavras ajudam a construir o sentido do texto.'], exemplos: [{ enunciado: 'No trecho "ele separa as mais doces e conta histórias", qual é o tempo verbal e que efeito ele produz?', passos: ['Identifique os verbos: separa e conta', 'Reconheça o tempo: presente do indicativo', 'Interprete: o presente mostra um hábito que se repete'], resposta: 'Presente do indicativo, que indica ação habitual.' }], caixas: [{ tipo: 'atencao', titulo: 'Atenção', texto: 'O presente do indicativo nem sempre fala do momento atual: também indica hábitos.' }] },
    pratica: { titulo: 'Hora de escrever', paragrafos: ['Pratique o que aprendeu com as atividades abaixo.'], exercicios: [{ enunciado: 'Qual é o tema do texto-base?', resposta: 'A relação de um feirante com os clientes do bairro.', dica: 'Pense no que o texto mais destaca.' }, { enunciado: 'Escreva um parágrafo descrevendo uma pessoa que trabalha perto da sua casa, com verbos no presente.', resposta: 'Resposta pessoal: confira se há descrição e verbos no presente.', dica: 'Comece apresentando a pessoa.' }] },
  },
  questoes: [
    { numero: 1, tipo: 'multipla', nivel: 'fácil', enunciado: 'Texto criado para esta prova: “Na feira do bairro, seu Nilo vende laranjas há muitos anos. Todo sábado, ele separa as mais doces para os clientes antigos e conta histórias de quando o bairro ainda era só mato.” Segundo o texto, o que seu Nilo vende?', alternativas: ['Verduras', 'Laranjas', 'Peixes', 'Roupas', 'Livros'], resposta: 'B', resolucao: ['Está escrito no texto: "vende laranjas".'] },
    { numero: 2, tipo: 'multipla', nivel: 'fácil', enunciado: 'Texto criado para esta prova: “Na feira do bairro, seu Nilo vende laranjas há muitos anos. Todo sábado, ele separa as mais doces para os clientes antigos e conta histórias de quando o bairro ainda era só mato.” Quando seu Nilo separa as laranjas mais doces?', alternativas: ['Todo dia', 'Toda segunda', 'Todo sábado', 'Todo domingo', 'Uma vez por ano'], resposta: 'C', resolucao: ['O texto diz: "Todo sábado, ele separa as mais doces".'] },
    { numero: 3, tipo: 'multipla', nivel: 'médio', enunciado: 'Texto criado para esta prova: “Na feira do bairro, seu Nilo vende laranjas há muitos anos. Todo sábado, ele separa as mais doces para os clientes antigos e conta histórias de quando o bairro ainda era só mato.” Ao separar as laranjas mais doces para os clientes antigos, o feirante demonstra:', alternativas: ['desprezo pelos clientes novos', 'cuidado e vínculo com quem o acompanha', 'pressa em terminar a venda', 'medo de perder o ponto', 'desinteresse pelo bairro'], resposta: 'B', resolucao: ['Inferência: guardar o melhor para os clientes antigos mostra cuidado e vínculo.'] },
    { numero: 4, tipo: 'multipla', nivel: 'médio', enunciado: 'Em "ele separa as mais doces e conta histórias", o tempo verbal predominante e o seu efeito são:', alternativas: ['pretérito perfeito: ação já terminada', 'presente do indicativo: ação habitual', 'futuro do presente: ação planejada', 'pretérito imperfeito: ação que durava', 'imperativo: ordem'], resposta: 'B', resolucao: ['"separa" e "conta" estão no presente do indicativo e indicam hábito.'] },
    { numero: 5, tipo: 'discursiva', nivel: 'médio', enunciado: 'Texto criado para esta prova: “Na feira do bairro, seu Nilo vende laranjas há muitos anos. Todo sábado, ele separa as mais doces para os clientes antigos e conta histórias de quando o bairro ainda era só mato.” Explique, com suas palavras, o que a expressão "só mato" revela sobre o bairro no passado.', alternativas: [], resposta: 'Que o bairro ainda não tinha ruas e casas: era uma área não urbanizada.', resolucao: ['"Só mato" indica ausência de construções.'] },
    { numero: 6, tipo: 'discursiva', nivel: 'difícil', enunciado: 'Texto criado para esta prova: “Na feira do bairro, seu Nilo vende laranjas há muitos anos. Todo sábado, ele separa as mais doces para os clientes antigos e conta histórias de quando o bairro ainda era só mato.” Que relação o texto sugere entre o feirante e os clientes antigos? Justifique com um trecho.', alternativas: [], resposta: 'Uma relação de amizade e confiança, pois ele separa as laranjas mais doces para eles.', resolucao: ['O trecho "separa as mais doces para os clientes antigos" comprova o cuidado.'] },
  ],
  resolver: [[1, 'B'], [2, 'C'], [3, 'A'], [4, 'B'], [5, 'Que o bairro ainda não tinha construções: era um terreno sem urbanização.'], [6, 'Uma relação de amizade e confiança, mostrada quando ele guarda as melhores laranjas para eles.']],
  jogos: {
    quiz: [
      { pergunta: 'O que é uma inferência?', alternativas: ['Uma conclusão tirada de pistas do texto', 'Uma cópia de um trecho', 'Um erro de ortografia', 'Um tipo de verbo'], correta: 0, explicacao: 'Inferir é concluir a partir das pistas do texto.' },
      { pergunta: 'O presente do indicativo pode indicar:', alternativas: ['hábito', 'só o passado', 'só o futuro', 'nada'], correta: 0, explicacao: 'Também indica ações habituais.' },
      { pergunta: 'Ao interpretar, devemos:', alternativas: ['voltar ao texto para justificar', 'ignorar o texto', 'responder de memória', 'copiar o título'], correta: 0, explicacao: 'A resposta deve ter base no texto.' },
      { pergunta: 'Texto "criado para a aula" significa que:', alternativas: ['não é de um autor publicado', 'é um clássico', 'é uma lei', 'é uma notícia real'], correta: 0, explicacao: 'Foi escrito para a atividade, sem autor publicado.' },
      { pergunta: 'Um parágrafo é:', alternativas: ['um conjunto de frases sobre uma ideia', 'uma palavra', 'uma letra', 'um verbo'], correta: 0, explicacao: 'Organiza as frases em torno de uma ideia.' },
    ],
    verdadeiro_falso: [
      { afirmacao: 'Toda resposta de interpretação deve ter base no texto.', verdadeiro: true, explicacao: 'Por isso voltamos ao texto.' },
      { afirmacao: 'O presente do indicativo só fala do momento em que se fala.', verdadeiro: false, explicacao: 'Também indica hábitos.' },
      { afirmacao: 'Inferir é copiar um trecho do texto.', verdadeiro: false, explicacao: 'Inferir é concluir a partir de pistas.' },
      { afirmacao: 'Ler duas vezes ajuda na compreensão.', verdadeiro: true, explicacao: 'A segunda leitura revela detalhes.' },
    ],
    pares: [
      { termo: 'Inferência', significado: 'conclusão a partir de pistas' },
      { termo: 'Presente do indicativo', significado: 'pode indicar ação habitual' },
      { termo: 'Texto-base', significado: 'texto lido antes das perguntas' },
      { termo: 'Parágrafo', significado: 'frases ligadas a uma ideia' },
    ],
    desafios: [],
  },
};

// ---------------------------------------------------------------------------
// Matérias do Fundamental 2 montadas a partir de dados compactos (Passo 3)
// ---------------------------------------------------------------------------
const MULTIPLA = (numero, nivel, enunciado, alternativas, resposta, resolucao) => ({ numero, tipo: 'multipla', nivel, enunciado, alternativas, resposta, resolucao: [resolucao] });
const DISCURSIVA = (numero, nivel, enunciado, resposta, resolucao) => ({ numero, tipo: 'discursiva', nivel, enunciado, alternativas: [], resposta, resolucao: [resolucao] });
const conteudo = (s) => ({ tipo: 'conteudo', notas: 'Converse com a turma antes de avançar.', ...s });

/** Monta o exemplo de uma matéria: slides, artigos, prova, 2ª resolução (diverge na questão 3) e jogos. */
function montar(d) {
  const [intro, teoria, aplic, prat] = [d.intro, d.teoria, d.aplic, d.prat];
  const paragrafo = (slides) => slides.map((x) => `${x.titulo}: ${(x.topicos || []).join('; ')}.`);
  return {
    slides: {
      introducao: intro.map(conteudo),
      teoria: teoria.map(conteudo),
      aplicacoes: aplic.map((a) => ({ tipo: 'exemplo', notas: 'Conduza a leitura passo a passo com a turma.', ...a })),
      pratica: prat.map((x) => ({ tipo: 'exercicio', notas: 'Dê tempo para pensar antes de discutir.', ...x })),
    },
    artigos: {
      introducao: { titulo: intro[0].titulo, paragrafos: paragrafo(intro), caixas: [{ tipo: 'curiosidade', titulo: 'Para pensar', texto: d.curiosidade }] },
      teoria: { titulo: teoria[0].titulo, paragrafos: paragrafo(teoria), caixas: [{ tipo: 'dica', titulo: 'Dica', texto: d.dica }] },
      aplicacoes: { titulo: aplic[0].titulo, paragrafos: ['Acompanhe o passo a passo abaixo.'], exemplos: aplic.map((a) => ({ enunciado: a.enunciado, passos: a.passos, resposta: a.resposta })), caixas: [{ tipo: 'atencao', titulo: 'Atenção', texto: d.atencao }] },
      pratica: { titulo: prat[0].titulo, paragrafos: ['Tente responder antes de abrir a resposta.'], exercicios: prat.map((x) => ({ enunciado: x.enunciado, resposta: x.resposta, dica: 'Releia o que vimos nesta aula.' })) },
    },
    questoes: d.questoes,
    resolver: d.questoes.map((q, i) => [q.numero, d.verificador[i]]),
    jogos: { quiz: d.quiz, verdadeiro_falso: d.vf, pares: d.pares, desafios: [] },
  };
}

const HISTORIA = montar({
  curiosidade: 'Muitos povos já navegavam e comerciavam pelo Oceano Índico antes da chegada dos portugueses.', dica: 'Monte uma linha do tempo no caderno com as quatro viagens.', atencao: 'Confira sempre a data e a fonte antes de usar um fato em sala.',
  intro: [{ titulo: 'De onde vêm a pimenta e a canela?', topicos: ['Eram muito valorizadas na Europa', 'Chegavam por rotas longas e caras', 'Como chegar a elas por outro caminho?'], destaque: 'Quem controla a rota controla o comércio.' }],
  teoria: [
    { titulo: 'As viagens portuguesas e espanholas', topicos: ['Bartolomeu Dias contorna o sul da África (1488)', 'Colombo chega à América (1492)', 'Vasco da Gama chega à Índia (1498)', 'Cabral chega ao Brasil (1500)'], destaque: 'Quatro viagens, quatro continentes ligados.' },
    { titulo: 'O Tratado de Tordesilhas', topicos: ['Assinado em 1494', 'Dividiu as terras novas entre Portugal e Espanha', 'Foi feito sem consultar os povos que viviam nelas'], destaque: 'Um acordo entre dois reinos europeus.' },
  ],
  aplic: [{ titulo: 'Fonte: a carta de Caminha', enunciado: 'Fonte: trecho da carta de Pero Vaz de Caminha ao rei D. Manuel I, de 1500. Quem escreve, para quem e com que objetivo?', passos: ['Identifique o autor e o destinatário', 'Observe o que o autor descreve', 'Pense no que ele deixa de fora: a visão dos povos que já viviam aqui'], resposta: 'Um escrivão informa o rei sobre as terras encontradas, do ponto de vista europeu.' }],
  prat: [{ titulo: 'Debate', enunciado: 'As navegações foram um "descobrimento" ou um encontro entre povos? Argumente.', resposta: 'Pontos esperados: já havia povos vivendo nas terras; interesses econômicos; consequências para indígenas e africanos.' }],
  questoes: [
    MULTIPLA(1, 'fácil', 'Quem chegou à Índia pelo mar em 1498?', ['Pedro Álvares Cabral', 'Cristóvão Colombo', 'Bartolomeu Dias', 'Vasco da Gama', 'Pero Vaz de Caminha'], 'D', 'Vasco da Gama chegou a Calicute em 1498.'),
    MULTIPLA(2, 'fácil', 'O Tratado de Tordesilhas, de 1494, dividiu as terras novas entre:', ['Portugal e Espanha', 'França e Inglaterra', 'Portugal e Inglaterra', 'Espanha e França', 'Holanda e Portugal'], 'A', 'O acordo foi entre as coroas de Portugal e da Espanha.'),
    MULTIPLA(3, 'médio', 'Qual era o principal interesse econômico inicial das navegações portuguesas?', ['Especiarias e rotas comerciais', 'Fábricas de tecidos', 'Petróleo', 'Turismo', 'Energia solar'], 'A', 'A busca por especiarias e por rotas comerciais mais curtas.'),
    MULTIPLA(4, 'médio', 'A carta de Pero Vaz de Caminha é uma fonte histórica porque:', ['é uma obra de ficção atual', 'é um registro escrito da época, do ponto de vista europeu', 'foi escrita por indígenas', 'é um mapa', 'é uma lei'], 'B', 'É um documento da época, produzido por um europeu.'),
    DISCURSIVA(5, 'médio', 'Explique por que dizer apenas que os europeus "descobriram" a América é uma visão limitada.', 'Porque já havia povos vivendo na América, com sociedades e culturas próprias.', 'Os povos originários já habitavam o continente.'),
    DISCURSIVA(6, 'difícil', 'Cite duas consequências das navegações para os povos da América.', 'Contato e conflitos com os europeus e a perda de terras.', 'Houve conflitos, doenças e perda de territórios.'),
  ],
  verificador: ['D', 'A', 'B', 'B', 'Porque a América já era habitada por povos com culturas próprias.', 'Conflitos com os europeus e perda de terras.'],
  quiz: [
    { pergunta: 'Colombo chegou à América em:', alternativas: ['1488', '1492', '1498', '1500'], correta: 1, explicacao: 'Foi em 1492.' },
    { pergunta: 'Cabral chegou ao Brasil em:', alternativas: ['1492', '1494', '1498', '1500'], correta: 3, explicacao: 'Foi em 1500.' },
    { pergunta: 'O Tratado de Tordesilhas foi assinado entre:', alternativas: ['Portugal e Espanha', 'Brasil e Portugal', 'França e Espanha', 'Inglaterra e Holanda'], correta: 0, explicacao: 'Entre as coroas ibéricas.' },
    { pergunta: 'Uma carta da época, como a de Caminha, é:', alternativas: ['fonte histórica', 'lenda', 'mapa atual', 'lei de hoje'], correta: 0, explicacao: 'É um documento produzido na época.' },
  ],
  vf: [
    { afirmacao: 'Antes dos europeus, a América já era habitada.', verdadeiro: true, explicacao: 'Havia muitos povos.' },
    { afirmacao: 'Vasco da Gama chegou à América em 1498.', verdadeiro: false, explicacao: 'Ele chegou à Índia.' },
    { afirmacao: 'As especiarias eram valiosas na Europa.', verdadeiro: true, explicacao: 'Eram muito procuradas.' },
  ],
  pares: [{ termo: 'Bartolomeu Dias', significado: 'contornou o sul da África (1488)' }, { termo: 'Colombo', significado: 'chegou à América (1492)' }, { termo: 'Vasco da Gama', significado: 'chegou à Índia (1498)' }, { termo: 'Cabral', significado: 'chegou ao Brasil (1500)' }],
});

const GEOGRAFIA = montar({
  curiosidade: 'Antes dos mapas digitais, marinheiros se orientavam pelas estrelas.', dica: 'Ao ler qualquer mapa, procure primeiro o título, a legenda e a escala.', atencao: 'Cuidado: escala 1:100.000 quer dizer que 1 cm no mapa são 100.000 cm na realidade.',
  intro: [{ titulo: 'Como você explica o caminho da escola?', topicos: ['Que referências você usa?', 'Direita e esquerda servem para todo mundo?', 'Como um desconhecido acharia o lugar?'], destaque: 'Precisamos de referências comuns para nos orientar.' }],
  teoria: [
    { titulo: 'Pontos cardeais', topicos: ['Norte, sul, leste e oeste', 'O Sol nasce, aproximadamente, a leste', 'A rosa dos ventos mostra a orientação no mapa'], destaque: 'Leste é o lado do nascente.' },
    { titulo: 'Escala', topicos: ['A escala mostra a redução da realidade no mapa', 'Em 1:100.000, 1 cm no mapa é 1 km na realidade', 'Quanto menor o número depois dos dois pontos, maior o detalhe'], destaque: 'Escala é a chave para medir distâncias.' },
  ],
  aplic: [{ titulo: 'Medindo no mapa', enunciado: 'Exercício criado para a aula: em um mapa com escala 1:100.000, duas cidades estão a 5 cm uma da outra. Qual é a distância real?', passos: ['1 cm no mapa = 100.000 cm = 1 km', '5 cm no mapa = 5 km'], resposta: '5 km' }],
  prat: [{ titulo: 'Mapa do caminho', enunciado: 'Desenhe o mapa do caminho de casa até a escola, com legenda e rosa dos ventos.', resposta: 'Esperado: título, legenda, rosa dos ventos e pontos de referência.' }],
  questoes: [
    MULTIPLA(1, 'fácil', 'O Sol nasce, aproximadamente, em qual ponto cardeal?', ['Norte', 'Sul', 'Leste', 'Oeste', 'Nordeste'], 'C', 'O nascente é a leste.'),
    MULTIPLA(2, 'médio', 'Em um mapa de escala 1:50.000, 2 cm representam na realidade:', ['0,5 km', '1 km', '2 km', '5 km', '10 km'], 'B', '1 cm = 50.000 cm = 0,5 km; 2 cm = 1 km.'),
    MULTIPLA(3, 'fácil', 'Qual elemento do mapa explica o significado dos símbolos e das cores?', ['Título', 'Legenda', 'Escala', 'Rosa dos ventos', 'Coordenadas'], 'B', 'A legenda explica os símbolos.'),
    MULTIPLA(4, 'fácil', 'A rosa dos ventos serve para:', ['indicar a orientação', 'medir distâncias', 'mostrar a população', 'mostrar a altitude', 'indicar o fuso horário'], 'A', 'Ela indica norte, sul, leste e oeste.'),
    DISCURSIVA(5, 'médio', 'Em um mapa de escala 1:200.000, 3 cm equivalem a quantos quilômetros reais?', '6 km', '1 cm = 2 km; 3 cm = 6 km.'),
    DISCURSIVA(6, 'fácil', 'Para que serve a legenda de um mapa?', 'Explicar o significado dos símbolos e das cores do mapa.', 'A legenda traduz os símbolos.'),
  ],
  verificador: ['C', 'B', 'C', 'A', '6 km', 'Explicar o que significam os símbolos e as cores usados no mapa.'],
  quiz: [
    { pergunta: 'O oposto do norte é o:', alternativas: ['sul', 'leste', 'oeste', 'nordeste'], correta: 0, explicacao: 'Norte e sul são opostos.' },
    { pergunta: 'A escala serve para:', alternativas: ['medir distâncias', 'dar nome ao mapa', 'mostrar a legenda', 'colorir o mapa'], correta: 0, explicacao: 'Relaciona o mapa à realidade.' },
    { pergunta: 'Em 1:100.000, 1 cm no mapa equivale a:', alternativas: ['100 m', '1 km', '10 km', '100 km'], correta: 1, explicacao: '100.000 cm = 1 km.' },
    { pergunta: 'O que a legenda explica?', alternativas: ['os símbolos', 'a escala', 'o relevo', 'a hora'], correta: 0, explicacao: 'Ela traduz os símbolos.' },
  ],
  vf: [
    { afirmacao: 'O Sol nasce, aproximadamente, a leste.', verdadeiro: true, explicacao: 'O nascente é a leste.' },
    { afirmacao: 'A rosa dos ventos mostra a escala do mapa.', verdadeiro: false, explicacao: 'Ela mostra a orientação.' },
    { afirmacao: 'Todo mapa precisa de título e legenda.', verdadeiro: true, explicacao: 'São elementos básicos.' },
  ],
  pares: [{ termo: 'Legenda', significado: 'explica os símbolos' }, { termo: 'Escala', significado: 'relaciona mapa e realidade' }, { termo: 'Rosa dos ventos', significado: 'mostra a orientação' }, { termo: 'Leste', significado: 'lado do nascente' }],
});

const INGLES = montar({
  curiosidade: 'O inglês é falado por pessoas de muitos países e com muitos sotaques diferentes.', dica: 'Fale as palavras em voz alta: a pronúncia se aprende ouvindo e repetindo.', atencao: 'Com he, she e it, o verbo ganha -s no simple present: he wakes, she goes.',
  intro: [{ titulo: 'Warm-up: your morning', topicos: ['What time do you wake up? (A que horas você acorda?)', 'Do you have breakfast at home? (Você toma café em casa?)', 'How do you go to school? (Como você vai à escola?)'], destaque: 'Answer in English, short and simple!' }],
  teoria: [{ titulo: 'Vocabulário: daily routine', topicos: ['wake up (uêik áp) = acordar', 'have breakfast (rév bréc-fast) = tomar café da manhã', 'go to school (gôu tu scúl) = ir à escola', 'brush my teeth (brâch mai títh) = escovar os dentes'], destaque: 'wake up' }],
  aplic: [{ titulo: 'Language in use: simple present', enunciado: 'He wakes up at seven. Why "wakes" and not "wake"?', passos: ['O sujeito é he (terceira pessoa do singular)', 'No simple present, acrescentamos -s ao verbo', 'I wake, you wake, he wakes'], resposta: 'He wakes up at seven.' }],
  prat: [{ titulo: 'Listening', enunciado: 'Listen: "She goes to school at eight." What time does she go to school?', resposta: 'At eight.' }, { titulo: 'Writing', enunciado: 'Write two sentences about your morning in English.', resposta: 'Exemplo: I wake up at six. I have breakfast at home.' }],
  questoes: [
    MULTIPLA(1, 'fácil', 'Choose the correct word: She ___ to school every day.', ['go', 'goes', 'going', 'gone', 'went'], 'B', 'Com she, o verbo leva -s: goes.'),
    MULTIPLA(2, 'fácil', 'Choose the correct sentence.', ['He wake up at six.', 'He wakes up at six.', 'He waking up at six.', 'He wakeing up at six.', 'He woke up at six now.'], 'B', 'He + verbo com -s.'),
    MULTIPLA(3, 'médio', 'What does "have breakfast" mean?', ['ir à escola', 'escovar os dentes', 'tomar café da manhã', 'acordar', 'dormir'], 'C', 'Have breakfast significa tomar café da manhã.'),
    MULTIPLA(4, 'médio', 'Complete: They ___ TV in the evening.', ['watches', 'watch', 'watching', 'is watch', 'watchs'], 'B', 'They usa o verbo sem -s.'),
    DISCURSIVA(5, 'médio', 'Write a sentence in English about what you do every morning, using the simple present.', 'I brush my teeth every morning.', 'Qualquer frase correta no simple present é aceita.'),
    DISCURSIVA(6, 'difícil', 'Translate to Portuguese: "She goes to school at eight."', 'Ela vai à escola às oito.', 'goes = vai; at eight = às oito.'),
  ],
  verificador: ['B', 'B', 'A', 'B', 'I wake up at six every morning.', 'Ela vai para a escola às oito horas.'],
  quiz: [
    { pergunta: 'What does "wake up" mean?', alternativas: ['acordar', 'dormir', 'comer', 'correr'], correta: 0, explicacao: 'Wake up = acordar.' },
    { pergunta: 'He ___ breakfast at seven.', alternativas: ['has', 'have', 'having', 'haves'], correta: 0, explicacao: 'Have vira has com he.' },
    { pergunta: 'Which sentence is correct?', alternativas: ['She goes to school.', 'She go to school.', 'She going to school.', 'She gos to school.'], correta: 0, explicacao: 'Goes com she.' },
    { pergunta: 'How do you say "escovar os dentes"?', alternativas: ['brush my teeth', 'wake up', 'go home', 'have lunch'], correta: 0, explicacao: 'Brush my teeth.' },
  ],
  vf: [
    { afirmacao: 'In "He wakes up", the verb has an -s.', verdadeiro: true, explicacao: 'Com he, o verbo ganha -s.' },
    { afirmacao: '"They watches TV" is correct.', verdadeiro: false, explicacao: 'They watch TV.' },
    { afirmacao: '"Go to school" means ir à escola.', verdadeiro: true, explicacao: 'Tradução direta.' },
  ],
  pares: [{ termo: 'wake up', significado: 'acordar' }, { termo: 'have breakfast', significado: 'tomar café da manhã' }, { termo: 'go to school', significado: 'ir à escola' }, { termo: 'brush my teeth', significado: 'escovar os dentes' }],
});

const ARTE = montar({
  curiosidade: 'Tarsila do Amaral foi uma das artistas do Modernismo brasileiro.', dica: 'Use pouca tinta e misture no papel para descobrir novas cores.', atencao: 'Use tesoura e cola com cuidado, sempre com a supervisão do professor.',
  intro: [{ titulo: 'Apreciação: Abaporu, de Tarsila do Amaral (1928)', topicos: ['Que cores você vê?', 'O que chama a atenção na forma da figura?', 'Que sensações a imagem provoca?'], destaque: 'Não existe resposta errada ao observar: existe olhar atento.' }],
  teoria: [
    { titulo: 'Cores primárias e secundárias', topicos: ['Primárias (pigmento): azul, amarelo e vermelho', 'Misturando duas primárias surgem as secundárias', 'Azul + amarelo = verde; amarelo + vermelho = laranja; vermelho + azul = roxo'], destaque: 'Três cores primárias geram as secundárias.' },
    { titulo: 'Tarsila e o Modernismo', topicos: ['Tarsila do Amaral foi uma pintora brasileira do Modernismo', 'O Abaporu é de 1928', 'Suas obras usam cores vivas e temas do Brasil'], destaque: 'Arte também conta a história do país.' },
  ],
  aplic: [{ titulo: 'Proposta prática: autorretrato em cores', enunciado: 'Desafio: pinte um autorretrato usando só as três cores primárias e as misturas. Materiais: papel, guache ou lápis de cor, pincel.', passos: ['Desenhe o contorno do rosto a lápis', 'Pinte com as três cores primárias', 'Misture para obter as secundárias', 'Dê um título à obra'], resposta: 'Um autorretrato em que se veem as primárias e as secundárias misturadas.' }],
  prat: [{ titulo: 'Roda de conversa', enunciado: 'O que a sua obra expressa? Que cores você escolheu e por quê?', resposta: 'Critérios: uso das cores, criatividade e capricho no processo.' }],
  questoes: [
    MULTIPLA(1, 'fácil', 'Quais são as três cores primárias (pigmento)?', ['azul, amarelo e vermelho', 'verde, laranja e roxo', 'preto, branco e cinza', 'azul, verde e rosa', 'amarelo, marrom e vermelho'], 'A', 'As primárias de pigmento são azul, amarelo e vermelho.'),
    MULTIPLA(2, 'fácil', 'Azul misturado com amarelo resulta em:', ['laranja', 'verde', 'roxo', 'marrom', 'rosa'], 'B', 'Azul + amarelo = verde.'),
    MULTIPLA(3, 'médio', 'Quem pintou o Abaporu, em 1928?', ['Tarsila do Amaral', 'Candido Portinari', 'Anita Malfatti', 'Di Cavalcanti', 'Aleijadinho'], 'A', 'O Abaporu é de Tarsila do Amaral.'),
    MULTIPLA(4, 'médio', 'O Abaporu é uma obra do movimento:', ['Barroco', 'Modernismo', 'Romantismo', 'Realismo', 'Neoclassicismo'], 'B', 'Pertence ao Modernismo brasileiro.'),
    DISCURSIVA(5, 'médio', 'Que cores secundárias surgem ao misturar as primárias duas a duas?', 'Verde, laranja e roxo.', 'Azul + amarelo, amarelo + vermelho e vermelho + azul.'),
    DISCURSIVA(6, 'médio', 'Descreva em duas frases o que você sente ao observar uma obra de arte à sua escolha.', 'Resposta pessoal: descrição das cores, formas e sensações.', 'Aceite respostas diferentes, desde que descrevam o que se vê e se sente.'),
  ],
  verificador: ['A', 'B', 'C', 'B', 'Verde, laranja e violeta.', 'Resposta pessoal descrevendo cores, formas e sensações.'],
  quiz: [
    { pergunta: 'Vermelho + amarelo resulta em:', alternativas: ['laranja', 'verde', 'roxo', 'azul'], correta: 0, explicacao: 'Vermelho + amarelo = laranja.' },
    { pergunta: 'Qual é uma cor primária?', alternativas: ['azul', 'verde', 'laranja', 'roxo'], correta: 0, explicacao: 'O azul é primária.' },
    { pergunta: 'Tarsila do Amaral é uma artista do:', alternativas: ['Modernismo brasileiro', 'Barroco', 'Renascimento', 'Pop Art'], correta: 0, explicacao: 'Foi uma das artistas do Modernismo.' },
    { pergunta: 'Apreciar uma obra é:', alternativas: ['observar com atenção', 'copiar', 'apagar', 'vender'], correta: 0, explicacao: 'É olhar com atenção e sentir.' },
  ],
  vf: [
    { afirmacao: 'As cores secundárias nascem da mistura das primárias.', verdadeiro: true, explicacao: 'É a base da mistura de pigmentos.' },
    { afirmacao: 'Verde é uma cor primária de pigmento.', verdadeiro: false, explicacao: 'É secundária.' },
    { afirmacao: 'Na apreciação, só existe uma resposta certa.', verdadeiro: false, explicacao: 'O olhar é pessoal.' },
  ],
  pares: [{ termo: 'Azul + amarelo', significado: 'verde' }, { termo: 'Amarelo + vermelho', significado: 'laranja' }, { termo: 'Vermelho + azul', significado: 'roxo' }, { termo: 'Abaporu', significado: 'obra de Tarsila do Amaral' }],
});

const EDUCACAO_FISICA = montar({
  curiosidade: 'O handebol é um esporte coletivo que combina corrida, passes e arremessos.', dica: 'Beba água antes e depois da atividade.', atencao: 'Antes de começar, confira se o piso está seco e livre de obstáculos.',
  intro: [{ titulo: 'Aquecimento de 8 minutos', topicos: ['Caminhada leve e rotação de ombros e tornozelos (3 min)', 'Corrida leve ao redor da quadra (3 min)', 'Polichinelos e agachamentos (2 min)'], destaque: 'Aquecer prepara o corpo e previne lesões.' }],
  teoria: [{ titulo: 'Fundamento: o passe', topicos: ['Passe de ombro: braço atrás e lançamento à frente', 'Recepção com as mãos abertas e braços relaxados', 'Em duplas, a 4 metros de distância', 'Troquem de posição a cada 2 minutos'], destaque: 'Olhe para o colega antes de passar.' }],
  aplic: [
    { titulo: 'Adaptação: cadeira de rodas', enunciado: 'Um aluno usa cadeira de rodas. Como ele participa dos passes?', passos: ['Mantenha a atividade em duplas', 'Ajuste a distância e a altura do passe', 'Use uma bola mais leve, se necessário'], resposta: 'Ele participa de todos os passes, com a atividade adaptada.' },
    { titulo: 'Segurança: piso molhado', enunciado: 'O piso da quadra está molhado. O que fazer?', passos: ['Interrompa a atividade', 'Seque o piso ou mude para o pátio'], resposta: 'A atividade só continua com o piso seguro.' },
  ],
  prat: [{ titulo: 'Alongamento', enunciado: 'Alongue os braços por 20 segundos de cada lado, respirando fundo.', resposta: 'Não force: pare se sentir dor.' }, { titulo: 'Roda de conversa', enunciado: 'O que aprendemos hoje e o que podemos melhorar na próxima aula?', resposta: 'Esperado: citar o passe, a cooperação e um ponto a melhorar.' }],
  questoes: [
    MULTIPLA(1, 'fácil', 'Qual é o principal objetivo do aquecimento?', ['preparar o corpo e reduzir o risco de lesões', 'cansar os alunos', 'substituir a atividade principal', 'diminuir a atenção', 'decidir quem ganha o jogo'], 'A', 'Aquecer prepara o corpo.'),
    MULTIPLA(2, 'fácil', 'No passe de ombro, o que fazer antes de passar?', ['fechar os olhos', 'olhar para o colega', 'correr para trás', 'esconder a bola', 'gritar'], 'B', 'Olhar para o colega garante um passe seguro.'),
    MULTIPLA(3, 'médio', 'Quando o piso da quadra está molhado, o correto é:', ['continuar normalmente', 'correr mais rápido', 'interromper e secar o piso ou mudar de local', 'jogar descalço', 'ignorar o risco'], 'C', 'Segurança em primeiro lugar.'),
    MULTIPLA(4, 'médio', 'A volta à calma serve para:', ['aumentar a intensidade', 'começar o jogo', 'iniciar a competição', 'desacelerar o corpo com alongamento e respiração', 'cancelar a aula'], 'D', 'Ajuda o corpo a voltar ao repouso.'),
    DISCURSIVA(5, 'médio', 'Cite dois cuidados de segurança antes de uma atividade na quadra.', 'Verificar o piso e usar calçado adequado.', 'Piso seco e calçado fechado reduzem o risco de quedas.'),
    DISCURSIVA(6, 'difícil', 'Como adaptar um passe para um aluno com mobilidade reduzida, sem excluí-lo?', 'Ajustar a distância e a altura e manter a participação na dupla.', 'A atividade se adapta ao aluno, e não o contrário.'),
  ],
  verificador: ['A', 'B', 'B', 'D', 'Conferir o piso e usar tênis adequado.', 'Mudar a distância e a altura do passe e manter o aluno na dupla.'],
  quiz: [
    { pergunta: 'O aquecimento acontece:', alternativas: ['antes da atividade principal', 'só no fim', 'nunca', 'só em dia de jogo'], correta: 0, explicacao: 'Prepara o corpo antes da atividade.' },
    { pergunta: 'No passe, devemos:', alternativas: ['olhar para o colega', 'fechar os olhos', 'virar de costas', 'esconder a bola'], correta: 0, explicacao: 'Olhar evita acidentes.' },
    { pergunta: 'Piso molhado exige:', alternativas: ['interromper e secar', 'correr mais', 'ignorar', 'jogar descalço'], correta: 0, explicacao: 'Evita quedas.' },
    { pergunta: 'Alongar ajuda a:', alternativas: ['desacelerar o corpo', 'ficar mais tenso', 'aumentar a dor', 'pular a aula'], correta: 0, explicacao: 'É a volta à calma.' },
  ],
  vf: [
    { afirmacao: 'Todos os alunos devem participar, com adaptações.', verdadeiro: true, explicacao: 'Ninguém fica de fora.' },
    { afirmacao: 'Hidratar-se não é importante na aula.', verdadeiro: false, explicacao: 'Beber água é importante.' },
    { afirmacao: 'Se sentir dor, é preciso parar o alongamento.', verdadeiro: true, explicacao: 'Não se deve forçar.' },
  ],
  pares: [{ termo: 'Aquecimento', significado: 'prepara o corpo' }, { termo: 'Passe', significado: 'fundamento do handebol' }, { termo: 'Adaptação', significado: 'garante a participação de todos' }, { termo: 'Volta à calma', significado: 'alongamento e respiração' }],
});

const BANCO = { ciencias: CIENCIAS, lingua_portuguesa: PORTUGUES, historia: HISTORIA, geografia: GEOGRAFIA, lingua_inglesa: INGLES, arte: ARTE, educacao_fisica: EDUCACAO_FISICA };

export const materiaTemExemplo = (materia) => Boolean(BANCO[materia]);

const TAREFAS = ['material', 'formatar', 'artigo', 'prova-multipla', 'prova-discursiva', 'resolver', 'jogos', 'comparar', 'regerar-slide', 'regerar-questao'];

/** Resposta simulada de uma matéria com exemplo pronto; null se a matéria ou a tarefa não têm. */
export function respostaDaMateria(materia, tarefa, texto) {
  const dados = BANCO[materia];
  if (!dados || !TAREFAS.includes(tarefa)) return null;
  const secao = texto.match(/\[secao:(\w+)\]/)?.[1];
  switch (tarefa) {
    case 'material':
      return JSON.stringify({ conteudo: ['Material de exemplo do modo demonstração.'], ideias_chave: [], formulas: [], exemplos: [], exercicios: [] });
    case 'formatar':
      return JSON.stringify({ slides: dados.slides[secao] || [] });
    case 'artigo':
      return JSON.stringify(dados.artigos[secao] || { paragrafos: ['Texto de exemplo.'] });
    case 'prova-multipla':
    case 'prova-discursiva': {
      const tipo = tarefa.slice('prova-'.length);
      return JSON.stringify({ questoes: dados.questoes.filter((q) => q.tipo === tipo) });
    }
    case 'resolver':
      return JSON.stringify({ respostas: dados.resolver.map(([numero, resposta]) => ({ numero, resposta })) });
    case 'jogos':
      return JSON.stringify(dados.jogos);
    case 'comparar': {
      const numeros = [...texto.matchAll(/"numero":(\d+)/g)].map((m) => Number(m[1]));
      return JSON.stringify({ comparacoes: numeros.map((numero) => ({ numero, equivalentes: true })) });
    }
    case 'regerar-slide': {
      const tipo = texto.match(/tipo "?(conteudo|exemplo|exercicio)/)?.[1] || 'conteudo';
      const todos = Object.values(dados.slides).flat();
      return JSON.stringify({ slide: { ...(todos.find((s) => s.tipo === tipo) || todos[0]), titulo: 'Nova versão do slide' } });
    }
    case 'regerar-questao': {
      const q = dados.questoes.find((x) => x.tipo === 'multipla');
      return JSON.stringify({ questao: q });
    }
    default:
      return null;
  }
}
