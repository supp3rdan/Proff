# Fluxo de dados e modelo de dados

[← README](../README.md) · [Arquitetura](ARQUITETURA.md) · [Casos de uso](CASOS_DE_USO.md) · [Operação e deploy](OPERACAO_E_DEPLOY.md)

## 1. DFD nível 0 (contexto)

```mermaid
flowchart LR
  PROF["Professor"]
  ALUNO["Aluno"]
  IA["APIs de IA<br/>Groq, Gemini, OpenRouter"]
  SUPA["Supabase<br/>Auth, Postgres, Realtime"]

  SIS(("Proff"))

  PROF -->|"credenciais, série, assunto, nível, edições, turmas, conteúdos do bimestre"| SIS
  SIS -->|"plano, slides, prova, gabarito, aula interativa, progresso, resultados"| PROF
  ALUNO -->|"apelido, acertos, total, erros"| SIS
  SIS -->|"página da aula interativa"| ALUNO
  SIS -->|"prompts"| IA
  IA -->|"conteúdo em JSON"| SIS
  SIS -->|"leitura e escrita de dados, validação de token"| SUPA
  SUPA -->|"linhas, usuário, eventos de tarefa"| SIS
```

## 2. DFD nível 1 (detalhado)

Processos numerados; armazenamentos são as tabelas do Postgres (`supabase/migrations/20261124000000_proff.sql`).

```mermaid
flowchart TB
  PROF["Professor"]
  ALUNO["Aluno"]
  IA["APIs de IA"]
  AUTH["Supabase Auth"]

  P1(("1 Autenticar<br/>sessao.js, db.usuarioDoToken"))
  P2(("2 Gerenciar aulas e turmas<br/>api/r.js"))
  P3(("3 Executar tarefas<br/>lib/tarefas.js"))
  P4(("4 Gerar com IA<br/>lib/ia.js, public/core"))
  P5(("5 Conferir gabarito<br/>gerador.js, sympy_comparar.py"))
  P6(("6 Publicar e servir aula interativa<br/>api/r.js, interativa/montar.js"))
  P7(("7 Resumir resultados<br/>lib/resultados.js"))
  P8(("8 Comunidade<br/>api/r.js"))

  D1[("D1 perfis")]
  D2[("D2 turmas")]
  D3[("D3 aulas")]
  D4[("D4 tarefas")]
  D5[("D5 questoes")]
  D6[("D6 sequencias")]
  D7[("D7 resultados")]
  D8[("D8 curtidas e avaliacoes_conteudo")]
  D9[("D9 cache_ia, eventos_ia, uso_diario")]
  D10[("D10 bncc e materias")]

  PROF -->|"e-mail e senha"| P1
  P1 <-->|"sessão, getUser"| AUTH
  AUTH -->|"gatilho ao criar usuário"| D1
  PROF -->|"pedido com token"| P2
  P1 -->|"usuário"| P2
  P2 <--> D2
  P2 <--> D3
  P2 <--> D6
  P2 -->|"cria tarefa"| D4
  D4 -->|"etapa pendente"| P3
  P3 -->|"progresso"| D4
  D4 -->|"realtime"| PROF
  P3 -->|"pedido de conteúdo"| P4
  P4 <-->|"cache e uso"| D9
  P4 <-->|"prompts e JSON"| IA
  P4 -->|"conteúdo"| P3
  D10 -->|"habilidades"| P4
  D8 -->|"plano bem avaliado como referência"| P4
  P3 -->|"aulas.estado"| D3
  P3 -->|"sequência gerada"| D6
  P3 -->|"prova"| P5
  P5 <-->|"verificação"| IA
  P5 -->|"questões conferidas"| D5
  P5 -->|"gabarito"| D3
  PROF -->|"publicar"| P6
  P6 -->|"slug e publica"| D3
  ALUNO -->|"GET /a/slug"| P6
  D3 -->|"estado.interativa"| P6
  P6 -->|"HTML"| ALUNO
  ALUNO -->|"resultado"| P6
  P6 --> D7
  D7 --> P7
  P7 -->|"médias e mais errados"| PROF
  PROF -->|"curtir, usar, avaliar"| P8
  P8 <--> D8
  P8 -->|"cópia da aula"| D3
```

## 3. Modelo de dados

```mermaid
erDiagram
  AUTH_USERS ||--|| PERFIS : "tem"
  AUTH_USERS ||--o{ TURMAS : "possui"
  AUTH_USERS ||--o{ AULAS : "possui"
  AUTH_USERS ||--o{ TAREFAS : "dispara"
  AUTH_USERS ||--o{ QUESTOES : "guarda"
  AUTH_USERS ||--o{ SEQUENCIAS : "planeja"
  AUTH_USERS ||--o{ USO_DIARIO : "consome"
  TURMAS |o--o{ AULAS : "agrupa"
  TURMAS |o--o{ SEQUENCIAS : "agrupa"
  AULAS |o--o{ AULAS : "origem_id"
  AULAS ||--o{ TAREFAS : "gera"
  AULAS |o--o{ QUESTOES : "originou"
  AULAS ||--o{ RESULTADOS : "recebe"
  AULAS ||--o{ CURTIDAS : "recebe"
  AULAS ||--o{ AVALIACOES_CONTEUDO : "recebe"
  AUTH_USERS ||--o{ CURTIDAS : "faz"
  AUTH_USERS ||--o{ AVALIACOES_CONTEUDO : "faz"

  PERFIS {
    uuid id PK
    text nome
    text escola
  }
  TURMAS {
    uuid id PK
    uuid professor_id FK
    text nome
    text etapa
    smallint serie
    text_array materias
    smallint ano_letivo
  }
  AULAS {
    uuid id PK
    uuid professor_id FK
    uuid turma_id FK
    text etapa
    smallint serie
    text materia FK
    text_array habilidades
    text assunto
    text observacoes
    text nivel
    smallint bimestre
    text titulo
    jsonb estado
    uuid origem_id FK
    boolean publica
    boolean comunidade
    text slug UK
    timestamptz atualizado_em
  }
  TAREFAS {
    uuid id PK
    uuid professor_id FK
    uuid aula_id FK
    uuid sequencia_id
    text tipo
    text status
    jsonb etapas
    text erro
    boolean sem_cache
    timestamptz travada_ate
  }
  QUESTOES {
    uuid id PK
    uuid professor_id FK
    uuid aula_id FK
    text etapa
    smallint serie
    text materia FK
    text_array habilidades
    text assunto
    text tipo
    text nivel
    text enunciado
    jsonb alternativas
    text resposta
    jsonb resolucao
  }
  SEQUENCIAS {
    uuid id PK
    uuid professor_id FK
    uuid turma_id FK
    text etapa
    smallint serie
    text materia FK
    smallint bimestre
    text conteudos
    smallint quantidade
    text titulo
    jsonb itens
    jsonb detalhes
  }
  RESULTADOS {
    uuid id PK
    uuid aula_id FK
    text apelido
    smallint acertos
    smallint total
    jsonb detalhes
  }
  CURTIDAS {
    uuid aula_id PK
    uuid professor_id PK
  }
  AVALIACOES_CONTEUDO {
    uuid id PK
    uuid aula_id FK
    uuid professor_id FK
    text parte
    smallint nota
    text comentario
  }
  USO_DIARIO {
    uuid professor_id PK
    date dia PK
    integer chamadas
  }
  CACHE_IA {
    text chave PK
    text tarefa
    jsonb resposta
    integer usos
  }
  EVENTOS_IA {
    bigint id PK
    text provedor
    text modelo
    text tarefa
    boolean ok
    integer ms
    text erro
  }
  BNCC {
    text codigo PK
    text etapa
    text componente
    smallint_array anos
    smallint competencia
    text texto
    text resumo
  }
  MATERIAS {
    text id PK
    text nome
    text_array etapas
    smallint ordem
  }
```

Observações:
- `tarefas.sequencia_id` e `sequencias.itens[].aula_id` **não** são chaves estrangeiras: a ligação é feita no código (`lib/tarefas.js`, rota `POST /v1/aulas`).
- `cache_ia`, `eventos_ia` e `bncc` não se ligam a nenhuma tabela. `aulas.materia`, `sequencias.materia` e `questoes.materia` são chaves estrangeiras para `materias.id`; `turmas.materias` é uma lista conferida pelo servidor.
- `preencher_etapa()` (gatilho em `aulas`, `turmas`, `sequencias` e `questoes`) preenche `etapa` pela série quando o insert não informa.
- Funções no banco: `registrar_uso(p_professor)` (soma e devolve as chamadas do dia), `travar_tarefa(p_tarefa, p_segundos)` (pega a trava se estiver livre), `saude_provedores(p_minutos)` (total e erros por provedor), `criar_perfil()` (gatilho em `auth.users`) e `tocar_atualizado_em()` (gatilho em `aulas` e `tarefas`).
- Toda função de `lib/db.js` tem uma versão em memória (objeto `M`) para `DB_MEMORIA=1`.

### Entidades do domínio

| Entidade | O que é | Regras no banco |
|---|---|---|
| `aulas` | Uma aula de uma matéria e um assunto para uma série, com todo o conteúdo gerado em `estado` | `etapa` `fundamental` (série 6 a 9) ou `medio` (série 1 a 3); `materia` do catálogo; até 3 `habilidades` escolhidas pelo professor; assunto até 150 caracteres; observações até 1500; nível `regular`, `reforco`, `avancado` ou `inclusao`; bimestre 1 a 4; `slug` único |
| `turmas` | Agrupa aulas e sequências de um professor | nome de 1 a 80 caracteres; etapa e série como em `aulas`; `materias` que o professor dá na turma |
| `tarefas` | Uma geração em andamento ou terminada | tipo `plano`, `slides`, `prova`, `interativa` ou `sequencia`; status `pendente`, `rodando`, `pronta` ou `erro` |
| `questoes` | Banco de questões do professor, alimentado pela conferência e por "trocar questão" | tipo `multipla` ou `discursiva`; etapa, matéria e habilidades do plano (filtro por habilidade com índice GIN) |
| `sequencias` | Planejamento do bimestre: lista de aulas (`itens`) e planejamento detalhado (`detalhes.planejamento`: ementa, habilidades, objetivos, conteúdos, competências, avaliação; `detalhes.cabecalho`: professor, escola, turma do .docx) | conteúdos até 2000 caracteres; quantidade de 2 a 20 |
| `resultados` | Envio de um aluno na aula interativa | apelido de 1 a 40; acertos ≥ 0; total > 0 |
| `curtidas`, `avaliacoes_conteudo` | Curtidas na comunidade e 👍/👎 do professor por parte da aula | nota -1 ou 1; parte `plano`, `slides`, `prova` ou `interativa` |
| `bncc` | As 883 habilidades do 6º ao 9º ano e do Ensino Médio, com o texto oficial (e os resumos antigos de EM13MAT) | código no formato da BNCC (`EF07HI06`, `EF67LP01`, `EM13CHS101`…); espelho de `public/core/bncc-dados.js`, gerado por `scripts/bncc-sql.js` |
| `materias` | As 14 matérias do catálogo e as etapas em que existem | espelho de `public/core/catalogo.js` (teste compara) |

### Estrutura de `aulas.estado` (jsonb)

Preenchida etapa por etapa pela fila (`lib/tarefas.js`) e editável pelo professor (`PATCH /v1/aulas/:id` aceita `plano`, `slides` e `prova`).

| Chave | Preenchida por | Conteúdo |
|---|---|---|
| `visao` | etapa `visao` | Visão geral do tema usada pelos outros prompts |
| `plano` | etapa `plano` | Plano de aula (inclui `titulo` e habilidades BNCC conferidas) |
| `materiais.<seção>` | etapa `material` ou `artigo` | Material de cada seção da aula |
| `secoes.<seção>` | etapa `formatar` | Slides de cada seção |
| `slides` | etapa `montar-slides` | Apresentação completa (`slides.slides[]`). Slide `conteudo` pode ter `imagem`: `{url, origem: 'commons' ou 'professor', alt, autor, licenca, licenca_url, pagina}` |
| `questoes.multipla`, `questoes.discursiva` | etapas `questoes:*` | Questões antes da conferência |
| `prova` | etapa `conferir` ou `questoes-do-banco` | `titulo`, `instrucoes`, `questoes[]` (cada uma com `numero`, `tipo`, `enunciado`, `alternativas`, `resposta`, `resolucao`, `verificacao`) |
| `verificacao` | etapa `conferir` | Resultado da conferência (`concluida`, `metodo` `ia` ou `sympy+ia`, `provedor`) |
| `versoes` | `POST /v1/aulas/:id/versoes` | Provas A e B; volta a `null` quando a prova muda |
| `correcao` | `POST /v1/aulas/:id/correcao` | `{alunos: [{nome, versao, respostas, porQuestao, acertos, total}], discursivas: {[numero]: [{nome, texto, sugestao, nota_final, revisada}]}, atualizado_em}`; volta a `null` quando a prova ou a versão B muda. O resumo (por habilidade, questão e aluno, sugestões de reforço) é calculado por `public/core/correcao.js`, no navegador e no painel da turma |
| `interativa` | etapas `artigo`, `visualizacoes`, `jogos` | `secoes`, `visualizacoes`, `jogos` (a aula só é publicável com `jogos`) |

## 4. Contratos críticos

Todas as rotas respondem JSON. Em erro: `{ "erro": "mensagem" }` com o status da [tabela de erros](ARQUITETURA.md#4-tratamento-de-erros).

### `GET /v1/status` (sem login)

```json
{ "proff": true, "modo": "servidor", "autenticacao": "supabase", "supabase": { "url": "https://xxxx.supabase.co", "anonKey": "sb_publishable_..." }, "provedores": ["groq", "gemini"], "limiteDiario": 400 }
```
No modo memória: `"autenticacao": "demo"` e `"supabase": null`.

### `POST /v1/aulas`

Entrada (forma validada com Zod em `lib/validacao.js`; regras do catálogo e da BNCC em `validarEntrada`, `public/core/gerador.js`):

| Campo | Regra |
|---|---|
| `etapa` | `fundamental` ou `medio` (opcional: vale a etapa da série) |
| `serie` | `6` a `9` no Fundamental, `1` a `3` no Médio (obrigatório) |
| `materia` | id do catálogo existente na etapa, ex.: `historia` (opcional: `matematica`) |
| `habilidades` | até 3 códigos da BNCC da matéria nessa série (opcional; o plano começa por elas) |
| `assunto` | texto de 1 a 150 caracteres (obrigatório) |
| `observacoes` | texto opcional |
| `nivel` | `regular` (padrão), `reforco`, `avancado` ou `inclusao` |
| `turma_id` | UUID de uma turma do professor (opcional) |
| `bimestre` | 1 a 4 (opcional) |
| `sequencia_id`, `ordem` | liga a aula a um item do planejamento do bimestre (opcional) |

Saída: `{ "aula": {...}, "tarefa": {...} }`. A tarefa já começa com o tipo `plano`.

### Objeto `tarefa`

```json
{ "id": "uuid", "tipo": "slides", "status": "rodando", "erro": null,
  "etapas": [ { "id": "material:introducao", "rotulo": "Parte 1: ... — material", "situacao": "pronto", "detalhe": "groq" } ] }
```
`situacao`: `aguardando`, `gerando`, `pronto` ou `erro`. A etapa pode ter `opcional: true`.

### `POST /v1/aulas/:id/gerar`

Entrada: `{ "tipo": "plano" | "slides" | "prova" | "interativa", "novo": false }`. 409 se a parte ainda está em preparação para a matéria (`parteDisponivel`). Exige plano antes de slides e prova, e slides antes da interativa (409). Se já existe tarefa ativa do mesmo tipo, devolve ela. Se a parte já está pronta ou `novo` é verdadeiro, limpa a parte e gera de novo sem cache.

### Rotas da aula (resumo)

| Rota | Entrada | Observação |
|---|---|---|
| `PATCH /v1/aulas/:id` | `plano`, `slides`, `prova` e campos da aula | mudar a prova zera `versoes` e `correcao`; imagem de slide é conferida (`limparImagem`) |
| `POST …/duplicar` | `{nivel, serie, turma_id}` | mesmo nível e série copia o conteúdo sem a correção; senão gera novo plano |
| `POST …/regerar-slide` | `{indice, pedido}` | mantém a imagem do slide |
| `POST …/regerar-questao` | `{numero, pedido}` | a questão nova entra no banco |
| `POST …/questoes-do-banco` | `{ids: [até 30], substituir}` | respeita a ordem dos ids; zera `versoes` e `correcao` |
| `POST …/imagem` | `{dados: base64}` (até 500 KB; JPEG, PNG ou WebP) | devolve `{url}`; o slide é salvo depois pelo `PATCH` |
| `POST …/publicar` | `{publica, comunidade}` | 409 sem jogos (`publica`) ou sem plano (`comunidade`) |
| `POST …/correcao` | `{texto}`, uma linha por aluno: `Nome (B): A C B` | `""` apaga a múltipla escolha e preserva as discursivas; devolve `{correcao, erros, resumo}` |
| `POST …/correcao/discursivas` | `{numero, respostas: [{nome, texto}], segunda}` | até 10 respostas, ou 1 redação; devolve `{correcao, provedor}`; 409 com geração em andamento |
| `PATCH …/correcao/discursivas` | `{numero, notas: [{nome, nota}]}` | `nota` de 0 a 1 (redação: pontos ÷ 1000); marca como revisada |
| `POST …/correcao/discursivas/apagar` | `{numero}` | apaga textos e notas da questão |

`GET /v1/uso` → `{usadas, limite, restantes, dia}` (dia de Manaus). `GET /v1/turmas/:id/painel` inclui `habilidades`.

### `POST /v1/publica/:slug/resultado` (sem login)

```json
{ "apelido": "Ana B.", "acertos": 12, "total": 14, "erros": ["quiz:2", "vf:1"] }
```
Regras: apelido até 40 caracteres sem `<`/`>`; `total` de 1 a 100; `acertos` ≤ `total`; até 50 códigos de erro no formato `(quiz|vf|par|desafio):N`; 429 acima de 300 envios em 10 minutos por aula.

### `GET /v1/bncc?materia=historia&serie=7` (sem login)

Saída: `{ materia, serie, fonte: { documento, orgao, url, arquivo, extraido_em }, habilidades: [{ codigo, texto, resumo, componente, competencia }] }`. Sem `materia`, vale `matematica`; matéria fora do catálogo ou série inválida → 400.

### Filtros de lista

`GET /v1/aulas?materia=&serie=&turma=&bimestre=&busca=`, `GET /v1/questoes?materia=&serie=&tipo=&nivel=fácil|médio|difícil&habilidade=EF07HI06&busca=`, `GET /v1/comunidade?materia=&serie=&busca=`. Valor fora do catálogo é ignorado.

### Turmas

`POST /v1/turmas` `{ nome, etapa, serie, materias: ["historia"], ano_letivo }` (Zod; cada matéria precisa existir na etapa).

### Planejamento do bimestre

- `POST /v1/sequencias` `{ etapa, serie, materia, bimestre, quantidade, conteudos, turma_id }` → `{ sequencia, tarefa }` (etapas `sequencia` e `planejamento`). Sem série ou matéria, valem as da turma.
- `POST /v1/sequencias/:id/detalhar` → `{ tarefa }` só com a etapa `planejamento` (409 se a lista de aulas ainda não existe).
- `PATCH /v1/sequencias/:id` `{ professor, escola, turma }` → `{ sequencia }` com `detalhes.cabecalho`. 503 com instrução se o banco não tem a coluna `detalhes`.
- `detalhes.planejamento`: `{ ementa, habilidades: [{ codigo, descricao, competencia, componente }], competencias_especificas: [3], area_competencias: "MAT", competencias_especificas_texto: { "3": "texto oficial" }, objetivos: [], conteudos: [{ tema, topicos: [] }], competencias_gerais: [1, 2], avaliacao: [], recuperacao }`. No Fundamental não há competências específicas numeradas nas habilidades (lista vazia). O .docx é montado no navegador a partir desse objeto.

### `POST /api/sympy_comparar` (interno)

Cabeçalho `x-worker-secret` obrigatório. Entrada `{ "pares": [ { "a": "x = -1/2", "b": "-0,5" } ] }` (até 20 pares por chamada). Saída `{ "resultados": [true] }`: cada item é `true`, `false` ou `null` (não foi possível decidir).

### `POST /api/r?rota=worker` (interno)

Cabeçalho `x-worker-secret` obrigatório. Entrada `{ "tarefa": "uuid" }`. Resposta 202 `{ "aceito": true }`, e a etapa roda em segundo plano.
