// Sugestões de assuntos por matéria e série (6º–9º ano e 1ª–3ª série).
// No Fundamental, seguem os objetos de conhecimento da BNCC de cada ano; no Médio, a BNCC
// não divide por série, então seguem a organização comum dos currículos e livros didáticos.
// São só sugestões: o professor pode digitar qualquer outro assunto.

export const ASSUNTOS = {
  lingua_portuguesa: {
    6: ['Notícia: leitura e estrutura', 'Contos e narrativas de aventura', 'Elementos da narrativa', 'Histórias em quadrinhos e tirinhas', 'Poema e recursos sonoros', 'Relato pessoal', 'Variação linguística', 'Substantivo e adjetivo', 'Verbo: tempos e modos', 'Pontuação', 'Acentuação gráfica'],
    7: ['Reportagem', 'Entrevista', 'Lendas e mitos', 'Crônica', 'Anúncio publicitário', 'Resenha', 'Cordel', 'Frase, oração e período', 'Sujeito e predicado', 'Advérbio e locução adverbial', 'Coesão referencial'],
    8: ['Artigo de opinião', 'Tese e argumentos', 'Carta do leitor e carta aberta', 'Texto teatral', 'Conto de enigma', 'Seminário e apresentação oral', 'Orações coordenadas', 'Vozes verbais', 'Transitividade verbal', 'Regência verbal e nominal', 'Figuras de linguagem'],
    9: ['Editorial', 'Texto dissertativo-argumentativo', 'Debate regrado', 'Fake news e checagem de fatos', 'Romance e conto contemporâneo', 'Poesia moderna', 'Orações subordinadas', 'Concordância verbal e nominal', 'Crase', 'Colocação pronominal', 'Conectivos e coesão'],
    1: ['Gêneros textuais e esferas de circulação', 'Variação linguística e preconceito linguístico', 'Trovadorismo', 'Humanismo e Classicismo', 'Quinhentismo', 'Barroco', 'Arcadismo', 'Classes de palavras', 'Estrutura e formação de palavras', 'Leitura de textos multimodais'],
    2: ['Romantismo: poesia', 'Romantismo: prosa', 'Realismo e Naturalismo', 'Machado de Assis', 'Parnasianismo', 'Simbolismo', 'Período simples: termos da oração', 'Período composto por coordenação', 'Período composto por subordinação', 'Pontuação e efeitos de sentido'],
    3: ['Pré-Modernismo', 'Semana de Arte Moderna de 1922', 'Modernismo: primeira fase', 'Modernismo: geração de 30', 'Geração de 45 e poesia concreta', 'Literatura contemporânea', 'Concordância verbal e nominal', 'Regência e crase', 'Argumentação e textos de opinião', 'Leitura e interpretação para o ENEM'],
  },
  redacao: {
    1: ['Tipos e gêneros textuais', 'Texto dissertativo: estrutura', 'Parágrafo e tópico frasal', 'Coesão e coerência', 'Norma-padrão na escrita', 'Resumo e resenha'],
    2: ['Texto dissertativo-argumentativo', 'Tese e tipos de argumento', 'Repertório sociocultural', 'Introdução e conclusão', 'Proposta de intervenção', 'Operadores argumentativos'],
    3: ['As cinco competências da redação do ENEM', 'Análise de temas do ENEM', 'Proposta de intervenção completa', 'Repertório legitimado e produtivo', 'Revisão e reescrita com a rubrica', 'Simulado de redação'],
  },
  matematica: {
    6: ['Sistema de numeração decimal', 'Operações com números naturais', 'Múltiplos e divisores', 'Frações: equivalência e comparação', 'Operações com frações', 'Números decimais', 'Porcentagem', 'Ângulos', 'Polígonos e quadriláteros', 'Perímetro e área', 'Plano cartesiano (1º quadrante)', 'Tabelas e gráficos'],
    7: ['Números inteiros', 'Números racionais', 'Razão e proporção', 'Grandezas diretamente e inversamente proporcionais', 'Porcentagem: acréscimos e descontos', 'Expressões algébricas', 'Equações do 1º grau', 'Retas paralelas cortadas por transversal', 'Triângulos: soma dos ângulos internos', 'Circunferência e comprimento', 'Área de figuras planas', 'Probabilidade', 'Média e gráficos'],
    8: ['Notação científica', 'Potenciação e radiciação', 'Dízimas periódicas e fração geratriz', 'Valor numérico de expressões algébricas', 'Sistemas de equações do 1º grau', 'Equação do 2º grau do tipo ax² = b', 'Sequências', 'Congruência de triângulos', 'Mediatriz e bissetriz', 'Área do círculo', 'Volume e capacidade', 'Princípio multiplicativo da contagem', 'Medidas de tendência central'],
    9: ['Números reais e irracionais', 'Potências e radicais', 'Porcentagens sucessivas', 'Produtos notáveis e fatoração', 'Equações do 2º grau', 'Noção de função', 'Teorema de Tales', 'Semelhança de triângulos', 'Relações métricas no triângulo retângulo', 'Teorema de Pitágoras', 'Volume de prismas e cilindros', 'Probabilidade', 'Leitura e construção de gráficos'],
    1: ['Conjuntos numéricos', 'Conceito de função', 'Função afim', 'Função quadrática', 'Função modular', 'Função exponencial', 'Logaritmos e função logarítmica', 'Progressão aritmética (PA)', 'Progressão geométrica (PG)', 'Trigonometria no triângulo retângulo', 'Porcentagem e juros simples e compostos', 'Estatística: gráficos e tabelas'],
    2: ['Ciclo trigonométrico', 'Funções trigonométricas', 'Matrizes', 'Determinantes', 'Sistemas lineares', 'Análise combinatória', 'Probabilidade', 'Geometria plana: áreas', 'Geometria espacial: prismas e cilindros', 'Geometria espacial: pirâmides e cones', 'Geometria espacial: esfera'],
    3: ['Geometria analítica: ponto e reta', 'Geometria analítica: circunferência', 'Cônicas', 'Números complexos', 'Polinômios', 'Equações algébricas', 'Estatística: medidas de tendência central e dispersão', 'Matemática financeira', 'Revisão para o ENEM'],
  },
  ciencias: {
    6: ['Misturas homogêneas e heterogêneas', 'Separação de misturas', 'Transformações químicas', 'Materiais sintéticos', 'Célula: unidade da vida', 'Níveis de organização dos seres vivos', 'Sistema nervoso', 'Visão e lentes', 'Sistema locomotor', 'Camadas da Terra e rochas', 'Fósseis', 'Forma e movimentos da Terra'],
    7: ['Máquinas simples', 'Calor e temperatura', 'Propagação do calor', 'Combustíveis e máquinas térmicas', 'Ecossistemas brasileiros', 'Impactos ambientais', 'Vacinas e saúde pública', 'Composição do ar e efeito estufa', 'Camada de ozônio', 'Placas tectônicas, vulcões e terremotos', 'Deriva continental'],
    8: ['Fontes e tipos de energia', 'Circuitos elétricos', 'Consumo de energia elétrica', 'Reprodução dos seres vivos', 'Puberdade e sistema reprodutor', 'Métodos contraceptivos e ISTs', 'Fases da Lua e eclipses', 'Estações do ano', 'Clima e previsão do tempo'],
    9: ['Estrutura da matéria e modelos atômicos', 'Mudanças de estado físico', 'Transformações químicas', 'Ondas, luz e cores', 'Radiações e suas aplicações', 'Hereditariedade e genética', 'Evolução: ideias de Lamarck e Darwin', 'Biodiversidade e unidades de conservação', 'Sistema Solar e Universo', 'Astronomia e vida fora da Terra'],
  },
  fisica: {
    1: ['Grandezas, unidades e notação científica', 'Movimento uniforme', 'Movimento uniformemente variado', 'Queda livre', 'Leis de Newton', 'Trabalho, energia e potência', 'Conservação da energia', 'Quantidade de movimento e colisões', 'Gravitação universal', 'Hidrostática'],
    2: ['Temperatura e escalas termométricas', 'Calorimetria', 'Dilatação térmica', 'Gases e termodinâmica', 'Máquinas térmicas', 'Óptica geométrica', 'Espelhos e lentes', 'Ondas', 'Acústica'],
    3: ['Carga elétrica e eletrização', 'Campo e potencial elétrico', 'Corrente elétrica e resistência', 'Circuitos elétricos', 'Potência e consumo de energia', 'Magnetismo', 'Indução eletromagnética', 'Física moderna: relatividade e quântica', 'Radioatividade'],
  },
  quimica: {
    1: ['Matéria e suas propriedades', 'Separação de misturas', 'Modelos atômicos', 'Tabela periódica', 'Ligações químicas', 'Funções inorgânicas', 'Reações químicas e balanceamento', 'Mol e massa molar', 'Estequiometria'],
    2: ['Soluções e concentração', 'Propriedades coligativas', 'Termoquímica', 'Cinética química', 'Equilíbrio químico', 'pH e pOH', 'Eletroquímica: pilhas', 'Eletrólise'],
    3: ['Introdução à química orgânica', 'Cadeias carbônicas', 'Hidrocarbonetos', 'Funções orgânicas', 'Isomeria', 'Reações orgânicas', 'Polímeros', 'Bioquímica', 'Química ambiental'],
  },
  biologia: {
    1: ['Características dos seres vivos', 'Origem da vida', 'Química da célula', 'Membrana plasmática e transportes', 'Citoplasma e organelas', 'Respiração celular e fotossíntese', 'Núcleo e divisão celular', 'Ecologia: cadeias e teias alimentares', 'Ciclos biogeoquímicos'],
    2: ['Classificação dos seres vivos', 'Vírus', 'Bactérias', 'Protozoários e algas', 'Fungos', 'Plantas', 'Animais invertebrados', 'Animais vertebrados', 'Fisiologia humana'],
    3: ['Primeira lei de Mendel', 'Segunda lei de Mendel', 'Grupos sanguíneos', 'DNA, genes e síntese de proteínas', 'Biotecnologia', 'Evolução', 'Populações e comunidades', 'Biomas brasileiros', 'Impactos ambientais e sustentabilidade'],
  },
  historia: {
    6: ['Tempo histórico e fontes', 'Origem da humanidade', 'Povoamento da América', 'Povos indígenas do Brasil', 'Antigo Egito e Mesopotâmia', 'Astecas, maias e incas', 'Grécia Antiga e a pólis', 'Roma Antiga', 'Cidadania na Grécia e em Roma', 'Escravidão, servidão e trabalho livre na Antiguidade', 'Cristianismo na Idade Média', 'Mulheres na Antiguidade e na Idade Média'],
    7: ['Modernidade e a ideia de Novo Mundo', 'Sociedades africanas e americanas antes dos europeus', 'Grandes navegações', 'Humanismo e Renascimento', 'Reformas religiosas', 'Monarquias absolutistas', 'Conquista da América e resistência indígena', 'América portuguesa: território e sociedade', 'Mercantilismo', 'Escravidão moderna e tráfico de escravizados'],
    8: ['Iluminismo e liberalismo', 'Revoluções inglesas', 'Revolução Industrial', 'Revolução Francesa', 'Rebeliões na América portuguesa', 'Independências na América', 'Revolução de São Domingo (Haiti)', 'Corte portuguesa no Brasil e independência', 'Primeiro Reinado e Regências', 'Segundo Reinado', 'Guerra do Paraguai', 'Escravidão e abolição no Brasil', 'Imperialismo na África e na Ásia'],
    9: ['Proclamação da República', 'Primeira República', 'População negra no pós-abolição', 'Primeira Guerra Mundial', 'Revolução Russa', 'Crise de 1929', 'Fascismo e nazismo', 'Segunda Guerra Mundial', 'Era Vargas', 'ONU e Declaração Universal dos Direitos Humanos', 'Guerra Fria', 'Ditadura civil-militar no Brasil', 'Redemocratização e Constituição de 1988', 'Descolonização da África e da Ásia', 'Globalização'],
    1: ['História e fontes históricas', 'Pré-história', 'Antiguidade oriental', 'Grécia Antiga', 'Roma Antiga', 'Idade Média', 'Renascimento e Reformas', 'Grandes navegações', 'Povos originários da América'],
    2: ['Brasil colonial', 'Escravidão e resistência no Brasil', 'Iluminismo', 'Revolução Industrial', 'Revolução Francesa', 'Independências na América', 'Brasil Império', 'Abolição da escravidão'],
    3: ['Primeira República', 'Primeira Guerra Mundial', 'Era Vargas', 'Segunda Guerra Mundial', 'Guerra Fria', 'Ditadura civil-militar', 'Redemocratização', 'Mundo contemporâneo e globalização'],
  },
  geografia: {
    6: ['Paisagem e lugar', 'Movimentos da Terra', 'Ciclo da água', 'Clima, solo, relevo e vegetação', 'Agricultura e transformação da paisagem', 'Cidades e natureza', 'Escalas cartográficas', 'Representações do relevo', 'Bacias hidrográficas', 'Ilha de calor e ações humanas no clima'],
    7: ['Formação territorial do Brasil', 'Territórios indígenas e quilombolas', 'População brasileira', 'Regiões brasileiras', 'Redes de transporte e comunicação', 'Industrialização brasileira', 'Mapas temáticos', 'Gráficos com dados do Brasil', 'Domínios morfoclimáticos do Brasil', 'Unidades de conservação'],
    8: ['Migrações', 'Dinâmica demográfica', 'Estado, nação e território', 'Organismos internacionais', 'Geopolítica da América', 'Integração regional: Mercosul', 'Urbanização na América Latina', 'Recursos hídricos da América Latina', 'África: população e economia', 'Antártica'],
    9: ['Globalização', 'Hegemonia europeia e colonialismo', 'Ocidente e Oriente', 'Europa: natureza e sociedade', 'Ásia: natureza e sociedade', 'Oceania', 'Industrialização e circulação de mercadorias', 'Urbanização e agropecuária', 'Cartografia: anamorfoses e croquis', 'Domínios morfoclimáticos do mundo'],
    1: ['Cartografia e orientação', 'Estrutura geológica e relevo', 'Clima e fenômenos atmosféricos', 'Hidrografia', 'Biomas e domínios morfoclimáticos', 'Questões ambientais globais', 'Recursos naturais e energia'],
    2: ['População mundial e brasileira', 'Migrações', 'Urbanização', 'Espaço agrário', 'Industrialização', 'Fontes de energia', 'Transportes e circulação'],
    3: ['Globalização e redes', 'Ordem mundial e geopolítica', 'Blocos econômicos', 'Conflitos territoriais', 'O Brasil no mundo', 'Desigualdades regionais', 'Desenvolvimento sustentável'],
  },
  filosofia: {
    1: ['O que é Filosofia', 'Mito e logos', 'Pré-socráticos', 'Sócrates e os sofistas', 'Platão', 'Aristóteles', 'Lógica e argumentação'],
    2: ['Teoria do conhecimento', 'Racionalismo e empirismo', 'Kant', 'Filosofia da ciência', 'Ética e moral', 'Liberdade e responsabilidade'],
    3: ['Filosofia política', 'Maquiavel', 'Contratualistas: Hobbes, Locke e Rousseau', 'Democracia e cidadania', 'Estética', 'Existencialismo', 'Filosofia contemporânea'],
  },
  sociologia: {
    1: ['O que é Sociologia', 'Durkheim e o fato social', 'Weber e a ação social', 'Marx e as classes sociais', 'Socialização e instituições', 'Cultura e identidade', 'Etnocentrismo e relativismo cultural'],
    2: ['Trabalho e sociedade', 'Desigualdade social', 'Estratificação e mobilidade social', 'Raça, etnia e racismo', 'Gênero e sociedade', 'Movimentos sociais', 'Violência e segurança pública'],
    3: ['Poder, Estado e governo', 'Democracia', 'Cidadania e direitos', 'Política no Brasil', 'Globalização', 'Mídia, tecnologia e sociedade', 'Juventude e projeto de vida'],
  },
  lingua_inglesa: {
    6: ['Greetings and introductions', 'Classroom language', 'Personal information', 'Family members', 'Numbers and colors', 'Daily routine (simple present)', 'There is / there are', 'Can (ability)', 'English in everyday life'],
    7: ['Present continuous', 'Simple past (regular verbs)', 'Simple past (irregular verbs)', 'Places in town', 'Biographies', 'Possessive adjectives and pronouns', 'Food and drinks', 'Countable and uncountable nouns', 'English around the world'],
    8: ['Future: will and going to', 'Comparatives and superlatives', 'Quantifiers', 'Past continuous', 'News and headlines', 'Digital genres: posts and comments', 'Linking words', 'Relative pronouns'],
    9: ['Present perfect', 'Modal verbs', 'If clauses (conditionals)', 'Passive voice', 'Argumentative texts', 'Reported speech', 'Global English and varieties', 'Reading strategies'],
    1: ['Reading strategies: skimming and scanning', 'Cognates and false friends', 'Simple tenses review', 'Personal and object pronouns', 'Text genres in English', 'Vocabulary in context'],
    2: ['Present perfect and past perfect', 'Modal verbs', 'Comparatives and superlatives', 'Phrasal verbs', 'Infographics and charts', 'Song lyrics and poems'],
    3: ['Conditionals', 'Passive voice', 'Reported speech', 'Connectors and discourse markers', 'ENEM: reading comprehension', 'Opinion articles in English'],
  },
  arte: {
    6: ['Elementos da linguagem visual', 'Arte rupestre e arte indígena', 'Desenho e observação', 'Cores primárias e secundárias', 'Música: som e silêncio', 'Instrumentos musicais e paisagem sonora', 'Dança: corpo e movimento', 'Jogos teatrais', 'Patrimônio cultural da comunidade'],
    7: ['Arte africana e afro-brasileira', 'Gravura e xilogravura', 'Escultura e modelagem', 'Música popular brasileira', 'Ritmos e percussão corporal', 'Danças tradicionais brasileiras', 'Improvisação teatral', 'Arte e festas populares'],
    8: ['Renascimento: arte e perspectiva', 'Fotografia', 'História em quadrinhos como arte', 'Música e tecnologia', 'Dança contemporânea', 'Teatro: personagem e cena', 'Arte urbana e grafite', 'Arte e meio ambiente'],
    9: ['Modernismo brasileiro', 'Vanguardas europeias', 'Arte contemporânea e instalação', 'Cinema e audiovisual', 'Performance', 'Música e identidade cultural', 'Teatro e crítica social', 'Arte digital'],
    1: ['O que é arte', 'Linguagens artísticas', 'Leitura de imagem', 'Arte brasileira colonial', 'Arte e patrimônio', 'Música e cultura juvenil'],
    2: ['Modernismo brasileiro', 'Vanguardas artísticas', 'Teatro brasileiro', 'Dança e sociedade', 'Fotografia e cinema', 'Arte e tecnologia'],
    3: ['Arte contemporânea', 'Arte urbana', 'Arte e política', 'Curadoria e exposição', 'Produção artística autoral', 'Arte, mídia e mercado'],
  },
  educacao_fisica: {
    6: ['Jogos eletrônicos e jogos de movimento', 'Esportes de marca', 'Esportes de precisão', 'Esportes de invasão', 'Ginástica de condicionamento físico', 'Danças urbanas', 'Lutas do Brasil', 'Práticas corporais de aventura urbanas'],
    7: ['Esportes técnico-combinatórios', 'Esportes de invasão: regras e táticas', 'Esportes de precisão', 'Ginástica e saúde', 'Danças urbanas', 'Lutas do Brasil: capoeira', 'Skate, parkour e patins'],
    8: ['Esportes de rede e parede', 'Esportes de campo e taco', 'Ginástica de conscientização corporal', 'Danças de salão', 'Lutas do mundo', 'Práticas corporais de aventura na natureza', 'Atividade física e saúde'],
    9: ['Esportes de invasão: sistemas táticos', 'Esportes de combate', 'Ginástica de condicionamento físico', 'Danças de salão', 'Lutas do mundo', 'Práticas de aventura na natureza', 'Esporte, mídia e consumo'],
    1: ['Atividade física, saúde e qualidade de vida', 'Esportes coletivos', 'Ginástica', 'Danças', 'Lutas', 'Práticas corporais de aventura'],
    2: ['Treinamento e capacidades físicas', 'Esportes individuais', 'Jogos e brincadeiras da cultura popular', 'Danças brasileiras', 'Corpo, mídia e padrões de beleza', 'Primeiros socorros'],
    3: ['Esporte e sociedade', 'Lazer e projeto de vida', 'Práticas corporais alternativas', 'Organização de eventos esportivos', 'Nutrição e exercício', 'Práticas inclusivas e paradesporto'],
  },
};

/** Sugestões da matéria na série (lista vazia se não houver). */
export const assuntosSugeridos = (materia, serie) => ASSUNTOS[materia]?.[Number(serie)] || [];
