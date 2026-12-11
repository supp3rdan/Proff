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

const BANCO = { ciencias: CIENCIAS, lingua_portuguesa: PORTUGUES };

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
