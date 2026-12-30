# Arquitetura e fluxos do sistema

[← README](../README.md) · [Fluxo de dados](FLUXO_DADOS.md) · [Casos de uso](CASOS_DE_USO.md) · [Operação e deploy](OPERACAO_E_DEPLOY.md)

## 1. Visão macro

O Proff é um site estático com uma API serverless. Não há framework nem bundler: o navegador carrega módulos ES direto de `public/`, e o servidor é **uma única função Node na Vercel** (`api/r.js`) mais uma função Python (`api/sympy_comparar.py`). Os dados e o login ficam no Supabase, e o conteúdo é gerado por APIs gratuitas de IA chamadas só pelo servidor.

```mermaid
flowchart LR
  subgraph Navegador
    APP["App do professor<br/>public/app.js + public/js/"]
    ALUNO["Página da aula interativa<br/>HTML gerado no servidor"]
    CONHECA["Apresentação<br/>public/conheca/"]
  end

  subgraph Vercel
    ESTATICO["Arquivos estáticos<br/>public/"]
    API["Função Node<br/>api/r.js"]
    SYMPY["Função Python<br/>api/sympy_comparar.py"]
    CORE["Núcleo compartilhado<br/>public/core/"]
    LIB["lib/: db, ia, tarefas, http"]
  end

  subgraph Supabase
    AUTH["Auth<br/>e-mail e senha, link mágico"]
    PG[("Postgres + RLS")]
    RT["Realtime<br/>tabela tarefas"]
  end

  subgraph IA["APIs de IA"]
    GROQ["Groq"]
    GEMINI["Gemini"]
    OR["OpenRouter"]
  end

  CDN["CDN jsDelivr<br/>KaTeX, pptxgenjs, MathJax, docx, supabase-js, qrcode"]

  APP -->|"GET arquivos"| ESTATICO
  APP -->|"/v1/rota + Bearer"| API
  APP -->|"login"| AUTH
  APP -->|"assina progresso"| RT
  APP --> CDN
  ALUNO -->|"POST resultado"| API
  API --> LIB
  LIB --> CORE
  LIB -->|"service_role"| PG
  LIB -->|"valida token"| AUTH
  LIB -->|"x-worker-secret"| SYMPY
  LIB -->|"worker: próximo lote"| API
  CORE --> GROQ
  CORE --> GEMINI
  CORE --> OR
  PG --> RT
```

### Camadas e módulos

| Camada | Caminho | Papel |
|---|---|---|
| Telas do professor | `public/app.js`, `public/js/views/aula.js`, `public/js/views/listas.js` | Roteamento por hash (`#/aulas`, `#/aula/<id>`, `#/turmas`, `#/bimestre`, `#/banco`, `#/comunidade`, `#/nova`) |
| Sessão e fila no cliente | `public/js/sessao.js` | Login Supabase, token, acompanhamento de tarefas (realtime + consulta a cada 3 s) |
| Cliente HTTP | `public/js/api.js` | `get`/`post`/`patch`/`del` em `/v1/...` com `Authorization: Bearer` |
| Componentes de DOM | `public/js/ui.js` | `el()`, janelas, avisos (`textContent`, nunca `innerHTML`) |
| Slides | `public/slides-render.js`, `public/slides.html`, `public/pptx.js`, `public/pptx-matematica.js` | Pré-visualização, apresentação em tela cheia e exportação `.pptx` no navegador |
| Núcleo compartilhado | `public/core/` | Prompts, cliente de IA com troca de provedor, validação, montagem de prova/slides, LaTeX; roda no navegador **e** no Node |
| Catálogo e BNCC | `public/core/catalogo.js`, `public/core/bncc.js`, `public/core/bncc-dados.js`, `public/core/prompt-base.js`, `public/core/assuntos.js` | Etapas, séries e matérias; 883 habilidades oficiais (6º ao 9º ano e Ensino Médio); regras e roteiro de aula por matéria; assuntos sugeridos por matéria e série |
| API | `api/r.js` | Roteador próprio (`rota(MÉTODO, 'padrão', fn)`), autenticação, posse dos dados, conversão de erros |
| Serviços do servidor | `lib/db.js`, `lib/ia.js`, `lib/tarefas.js`, `lib/http.js`, `lib/resultados.js`, `lib/validacao.js` | Dados, IA com cache/limite, fila de geração, validação das entradas com Zod, utilitários |
| Conferência simbólica | `api/sympy_comparar.py` | Compara respostas discursivas com SymPy |
| Banco | `supabase/migrations/` (`20261124000000_proff.sql`, `20261125000000_planejamento_detalhado.sql`, `20261211000000_materias.sql`, `20261211000001_bncc_completa.sql`) | Tabelas, RLS, funções RPC, gatilhos, realtime, matérias e BNCC completa |
| Scripts da BNCC | `scripts/bncc-extrair.py`, `scripts/bncc-sql.js` | Extraem o texto oficial do PDF do MEC para `bncc-dados.js` e geram o SQL espelho |
| Servidor local | `server.js` | Serve `public/`, imita as reescritas da Vercel e chama `api/r.js` |

### Integrações externas

| Serviço | Uso | Onde |
|---|---|---|
| Supabase Auth | Cadastro, login por senha ou link, recuperação de senha; validação do token no servidor | `public/js/sessao.js`, `lib/db.js` (`usuarioDoToken`) |
| Supabase Postgres | Todos os dados (via `service_role` no servidor) | `lib/db.js` |
| Supabase Realtime | Progresso das tarefas em tempo real (`postgres_changes` em `tarefas`) | `public/js/sessao.js` |
| Groq, Gemini, OpenRouter | Geração de conteúdo e conferência de gabarito | `public/core/llm.js`, `lib/ia.js` |
| Supabase Storage | Imagens enviadas pelo professor (balde público `imagens-aulas`, criado no 1º envio) | `lib/db.js` (`salvarImagem`) |
| Wikimedia Commons | Busca de imagens livres, direto do navegador | `public/core/imagens.js`, `public/js/views/aula-imagens.js` |
| jsDelivr | KaTeX, pptxgenjs, MathJax (fórmulas em imagem no .pptx), docx 9.8.1 (planejamento em Word), supabase-js, qrcode-generator | `public/index.html`, `public/slides.html`, `public/pptx-matematica.js`, `public/js/sessao.js`, `public/js/views/aula.js` |
| Google Classroom e WhatsApp | Só links de compartilhamento (`classroom.google.com/share?url=…`, `wa.me/?text=…`); sem API | `public/js/views/aula.js` |

## 2. Fluxos principais

### 2.1 Login e chamada autenticada

O navegador faz login direto no Supabase. Cada chamada à API leva o `access_token`, e o servidor confirma o usuário com `auth.getUser(token)`. No modo de demonstração (`DB_MEMORIA=1`), o login é só um e-mail (`POST /v1/login-demo`) e o token fica em memória.

```mermaid
sequenceDiagram
  autonumber
  actor P as Professor
  participant N as Navegador (sessao.js)
  participant SA as Supabase Auth
  participant API as api/r.js
  participant DB as lib/db.js

  N->>API: GET /v1/status
  API-->>N: modo, url e chave pública do Supabase, provedores
  P->>N: e-mail e senha
  N->>SA: signInWithPassword ou signUp
  SA-->>N: sessão com access_token
  N->>API: GET /v1/aulas com Authorization Bearer
  API->>DB: usuarioDoToken(token)
  DB->>SA: auth.getUser(token)
  SA-->>DB: usuário
  alt token inválido ou ausente
    API-->>N: 401 Faça login para continuar
  else válido
    API->>DB: listarAulas(professor_id)
    DB-->>API: aulas
    API-->>N: 200 aulas
  end
```

Outros caminhos de login no cliente (`public/js/sessao.js`): link por e-mail (`signInWithOtp`), "Esqueci / criar senha" (`resetPasswordForEmail` e evento `PASSWORD_RECOVERY`, que abre a janela de nova senha) e o botão **Senha** para quem já está logado (`updateUser`).

### 2.2 Geração em segundo plano (fila de tarefas)

Cada parte da aula (plano, slides, prova, interativa) e o planejamento do bimestre viram uma **tarefa** com uma lista de `etapas`. Cada execução da função faz **um lote** e chama o próximo por HTTP, para que nenhuma execução passe do tempo limite da Vercel. A trava (`travar_tarefa`) impede dois workers na mesma tarefa.

Um lote é uma etapa sozinha (plano, montar, conferir, revisar) ou até `ETAPAS_PARALELAS` (padrão 3) etapas independentes ao mesmo tempo (material, slides, questões, artigos). Os slides de uma parte esperam o material dela. As etapas de um lote mudam o mesmo `estado`, por isso as gravações passam por uma fila (`criarFila`).

```mermaid
sequenceDiagram
  autonumber
  actor P as Professor
  participant N as Navegador
  participant API as api/r.js
  participant T as lib/tarefas.js
  participant IA as lib/ia.js e public/core
  participant DB as Supabase Postgres
  participant RT as Supabase Realtime

  P->>N: Gerar slides
  N->>API: POST /v1/aulas/:id/gerar com tipo slides
  API->>DB: confere dono e pré-requisito
  API->>T: iniciarTarefa(tipo, aula)
  T->>DB: insert tarefas com etapas
  T-->>API: tarefa criada
  API-->>N: 200 tarefa
  N->>RT: assina UPDATE da tarefa
  loop até não restar etapa aguardando
    T->>DB: travar_tarefa(id, 240 s)
    T->>IA: executa o lote de etapas
    IA-->>T: conteúdo em JSON
    T->>DB: salva aulas.estado e etapas
    DB-->>RT: UPDATE em tarefas
    RT-->>N: progresso
    T->>API: POST /api/r?rota=worker com x-worker-secret
  end
  T->>DB: status pronta ou erro
  N->>API: GET /v1/aulas/:id
  API-->>N: aula com o conteúdo novo
```

Detalhes do encadeamento (`lib/tarefas.js`):

- `iniciarTarefa` cria a linha e já roda a 1ª etapa na mesma execução (`processar`).
- `agendar` chama o worker em `APP_URL` ou `VERCEL_URL`. Sem endereço, ou no modo memória, roda as etapas em sequência no mesmo processo (`FILA_HTTP=1` força o HTTP em teste).
- `emSegundoPlano` usa `waitUntil` de `@vercel/functions` para manter a execução viva depois da resposta.
- `retomarSeParada` é chamada por `GET /v1/aulas/:id`, `GET /v1/tarefas/:id` e `GET /v1/sequencias/:id`: se a tarefa está pendente ou rodando, sem trava e parada há mais de 20 s, a etapa roda de novo ali mesmo.
- Etapas presas em `gerando` (worker caiu) voltam para `aguardando`. `dependeDeFalha` marca como erro as etapas que dependem de uma que falhou, e a etapa `visualizacoes` é opcional.

Etapas por tipo (`etapasDaTarefa`):

| Tipo | Etapas |
|---|---|
| `plano` | `visao` → `plano` |
| `slides` | `material:<seção>` e `formatar:<seção>` para cada seção de `public/core/estrutura.js` → `montar-slides` |
| `prova` | `questoes:multipla` → `questoes:discursiva` → `conferir` |
| `interativa` | `artigo:<seção>` para cada seção → `visualizacoes` (opcional) → `jogos` |
| `sequencia` | `sequencia` (lista de aulas, pulada se já existe) → `planejamento` (opcional: ementa, BNCC, objetivos, conteúdos, competências, avaliação) |

### 2.3 Chamada à IA (cache, limite, troca de provedor)

```mermaid
sequenceDiagram
  autonumber
  participant G as public/core/gerador.js
  participant S as lib/ia.js (clienteServidor)
  participant DB as Supabase Postgres
  participant L as public/core/llm.js
  participant P1 as Provedor 1
  participant P2 as Provedor 2

  G->>S: gerarJSON(pedido)
  S->>DB: lerCache(sha256 do pedido)
  alt resposta em cache e sem "gerar de novo"
    DB-->>S: resposta
    S-->>G: dados, provedor cache
  else sem cache
    S->>DB: registrar_uso(professor)
    alt passou de LIMITE_DIARIO
      S-->>G: ErroLimite (429)
    else dentro do limite
      S->>L: gerarJSON
      L->>P1: chat completions (modelo do perfil)
      alt falha, cota ou JSON inválido
        L->>P2: mesmo pedido
        P2-->>L: JSON
      else ok
        P1-->>L: JSON
      end
      L->>DB: eventos_ia (provedor, modelo, ok, ms)
      L-->>S: dados
      S->>DB: gravarCache
      S-->>G: dados, provedor
    end
  end
```

- Ordem padrão: `groq` → `gemini` → `openrouter` (`ORDEM_DE_USO`). `lib/ia.js` manda para o fim um provedor com 3 ou mais chamadas e taxa de erro acima de 50% nos últimos 30 minutos (`saude_provedores`), consultado no máximo uma vez por minuto.
- Cada provedor tem uma **lista de modelos** por perfil (`texto` ou `matematica`). Se um modelo some ou fica sem cota, tenta o próximo e lembra qual funcionou (`MODELO_QUE_FUNCIONOU`).
- Se todos falharem com erro passageiro (503, 502, 500, 429, tempo esgotado, rede), espera `IA_ESPERA_MS` (4 s) e tenta mais uma vez.
- `corrigirChaves` reconhece a chave pelo prefixo e corrige chaves trocadas entre variáveis.

### 2.4 Conferência do gabarito

```mermaid
sequenceDiagram
  autonumber
  participant T as lib/tarefas.js (etapa conferir)
  participant G as gerador.js (conferirProva)
  participant M as Outro provedor (perfil matematica)
  participant S as api/sympy_comparar.py
  participant DB as Supabase Postgres

  T->>G: questões da prova
  G->>M: resolver todas as questões (começa pelo 2º provedor)
  M-->>G: respostas do verificador
  Note over G: múltipla escolha compara a letra, discursiva compara o texto normalizado
  opt discursivas que não bateram
    G->>S: pares de respostas com x-worker-secret
    S-->>G: equivalente, diferente ou não sei
  end
  opt pares que o SymPy não decidiu
    G->>M: comparar equivalência
    M-->>G: equivalentes sim ou não
  end
  G-->>T: questões com verificacao e método ia ou sympy+ia
  T->>DB: aulas.estado.prova e questoes (banco do professor)
```

`api/sympy_comparar.py` só responde com o cabeçalho `x-worker-secret` correto, aceita uma lista branca de funções e compara números com tolerância pelas casas decimais. No `server.js` local ela responde 501, e a conferência fica só com a IA.

### 2.5 Aula interativa pública

```mermaid
sequenceDiagram
  autonumber
  actor P as Professor
  actor A as Aluno
  participant API as api/r.js
  participant DB as Supabase Postgres
  participant M as public/interativa/montar.js

  P->>API: POST /v1/aulas/:id/publicar com publica true
  API->>DB: grava publica e slug (8 caracteres)
  API-->>P: link /a/slug e QR Code desenhado no navegador
  A->>API: GET /a/slug (reescrito para publica/slug)
  API->>DB: obterAulaPorSlug
  API->>M: dadosDaPagina e montarPaginaInterativa
  M-->>API: HTML único com CSS, runtime e dados embutidos
  API-->>A: página
  A->>API: POST /v1/publica/slug/resultado com apelido, acertos, total e erros
  API->>DB: insert resultados (até 300 envios em 10 minutos por aula)
  P->>API: GET /v1/aulas/:id/resultados ou /v1/turmas/:id/painel
  API-->>P: média, envios e questões mais erradas
```

### 2.6 Matérias, séries e BNCC

Ordem de escolha na nova aula: **turma (opcional) → etapa → série → matéria → até 3 habilidades da BNCC → assunto**.

```mermaid
flowchart LR
  F["Formulário (listas.js)"] -->|"GET /v1/bncc?materia&serie"| B["bncc.js: habilidadesDe()"]
  F -->|"POST /v1/aulas"| Z["validacao.js (Zod): forma e tamanhos"]
  Z --> V["gerador.js: validarEntrada()<br/>matéria existe na etapa,<br/>habilidades da série"]
  V --> T["tarefa plano"]
  T --> R["relevantes(): até 20 habilidades<br/>que combinam com o assunto"]
  R --> P["prompts.js + prompt-base.js<br/>regras e roteiro da matéria"]
  P --> C["conferirBncc(): só códigos<br/>da lista oficial completa"]
```

- **Séries:** 6 a 9 = Ensino Fundamental (anos finais); 1 a 3 = Ensino Médio. Os números não se repetem, então a série já diz a etapa (`etapaDaSerie`); a coluna `etapa` existe no banco e é conferida por `check`.
- **Habilidades:** o texto oficial está em `public/core/bncc-dados.js`, extraído do PDF do MEC por `scripts/bncc-extrair.py` (aborta se faltar algum número na sequência). O navegador não carrega esse arquivo: pede a lista já filtrada em `GET /v1/bncc`. A tabela `bncc` do banco é espelho, gerada por `scripts/bncc-sql.js`, e um teste compara os dois.
- **Prompts por matéria:** `prompt-base.js` tem, para cada matéria, regras próprias (ex.: História pede datas só com certeza e marca `[CONFERIR]`), o roteiro da aula e os campos extras da visão geral (fontes, vocabulário, materiais…). Matemática mantém o texto e o roteiro anteriores.
- **Economia de tokens:** a IA recebe só as habilidades mais parecidas com o assunto (`relevantes`, 20 no plano e 30 no planejamento); a conferência usa a lista completa da matéria na série.
- **Partes liberadas por matéria:** `MATERIAS[].partes` em `catalogo.js`. Uma parte só entra em `partes` com validador próprio (hoje as 14 matérias têm todas as partes; validadores em `public/core/validadores.js`: estrutura das questões e `[CONFERIR]` em todas, grandezas com unidade e segurança de experimentos em Ciências, texto-base em Língua Portuguesa, datas e séculos em História/Geografia/Arte, dado numérico com fonte em Geografia, texto em inglês em Língua Inglesa e aquecimento/volta à calma/soma dos tempos no plano de Educação Física; Física e Química comparam grandezas com unidade e depois SymPy; Química confere equações balanceadas; Filosofia e Sociologia alertam citação literal; Redação corrige pela rubrica do ENEM (5 competências, 0 a 200; gabarito gerado por código) sem segunda resolução; a 2ª resolução por outro modelo vale para todas); `POST /v1/aulas/:id/gerar` responde 409 para as outras partes e a tela mostra "em breve".
- **Partes da aula por matéria:** `secoesDaMateria` (`estrutura.js`) dá nome, instruções e formato de cada parte; fora de Matemática, Física e Química não há a parte "Fórmulas". Os slides levam `secaoTitulo`, usado no Reveal.js e no PowerPoint.
- **Correção em lote e desempenho por habilidade:** `public/core/correcao.js` (sem IA) lê "Nome (B): A C B D", corrige pelas versões A/B e agrupa por habilidade; cada questão só aceita como habilidade um código do próprio plano. O painel da turma soma as correções das aulas.
- **Planejamento anual:** é uma sequência com `detalhes.abrangencia = 'anual'` (sem coluna nova). A tarefa tem uma etapa (`planejamento-anual`); `validarPlanejamentoAnual` exige os 4 bimestres, tira habilidades fora da lista oficial ou repetidas entre bimestres e calcula a cobertura da BNCC da série. "Detalhar este bimestre" cria uma sequência bimestral comum, com as habilidades previstas no ano em primeiro lugar no prompt.
- **Limite diário:** `LIMITE_DIARIO` pedidos à IA por professor, contados no dia de Manaus (`registrar_uso` e `db.diaDeHoje`); `GET /v1/uso` alimenta o selo do topo.

## 3. Decisões técnicas

| Decisão | Motivo (no código) |
|---|---|
| Uma função Node para todas as rotas (`api/r.js`) | Limite de funções do plano gratuito da Vercel (comentário no topo do arquivo) |
| Fila com um lote de etapas por execução | Evitar o tempo limite das funções, mostrar progresso por etapa e gerar em paralelo só o que é independente |
| Leitura do cartão-resposta no navegador | A foto do aluno não sai do aparelho e não gasta IA |
| Nota de discursiva só depois do aceite do professor | A IA erra; critérios, níveis e soma são conferidos por código |
| `public/core/` compartilhado | O mesmo código de prompts e validação roda no navegador e no servidor; o `vercel.json` inclui a pasta na função (`includeFiles`) |
| Chaves de IA só no servidor | `lib/ia.js` lê do ambiente; o navegador nunca recebe as chaves |
| `service_role` no servidor + RLS no banco | O backend confere o dono no código (`aulaDoProfessor`, `turmaDoProfessor`…) e o RLS protege o acesso direto pelo navegador |
| Modo memória (`DB_MEMORIA=1`) e IA simulada (`LLM_MOCK=1`) | Rodar e testar sem Supabase e sem chaves; os testes de integração usam esse modo |
| `__VERSAO__` nos endereços dos arquivos | Evitar cache antigo no navegador; `scripts/build.js` troca pelo commit no deploy |
| PowerPoint e Word gerados no navegador (pptxgenjs, docx) | A IA gera só o conteúdo; o layout é fixo no código (`public/pptx.js`, `public/core/planejamento-docx.js`) |
| BNCC oficial no código, banco como espelho | O mesmo texto serve prompts, validação, testes e o modo memória; o SQL é gerado do código e comparado por teste |
| Zod só no servidor (`lib/validacao.js`) | Forma, tipos e tamanhos das entradas; as regras do catálogo ficam em `gerador.js`, que também roda no navegador |

## 4. Tratamento de erros

- O roteador (`api/r.js`, função `handler`) converte as exceções: `ErroHttp(status)` → status informado; `ErroEntrada` (de `gerador.js`) → 400; `ErroLimite` → 429; `ErroLLM` → 503; qualquer outra → 500 com mensagem genérica (o detalhe vai para `console.error`). Rota inexistente → 404.
- Validação de entrada: esquemas Zod em `lib/validacao.js` para criar aula, turma e sequência e para `GET /v1/bncc` (a 1ª mensagem vira `ErroEntrada`, 400); nas demais rotas, `id()` (UUID), `inteiro(v, min, max)`, `texto(v, max)` e limite de 400 KB para conteúdo editado; corpo da requisição limitado a 800 KB (`lib/http.js`).
- Banco sem a migration nova: `lib/db.js` reconhece a coluna ou tabela que falta (`etapa`, `materia`, `materias`, `habilidades`, `detalhes`) e lança `ErroBancoDesatualizado` (503) com o nome do arquivo a rodar.
- Na fila, o erro de uma etapa fica na própria etapa (`situacao: 'erro'`, `detalhe`) e a tarefa termina com `status: 'erro'` e a lista do que falhou, sem derrubar as outras etapas.
- No cliente, `traduzirErro` (`public/js/sessao.js`) traduz as mensagens do Supabase Auth, e `mostrarErro`/`aviso` (`public/js/ui.js`) exibem as da API.

## 5. Segurança

- **Autenticação:** todas as rotas exigem token, exceto `status`, `login-demo` (só no modo memória), `bncc`, `publica/:slug`, `publica/:slug/resultado` e `worker`.
- **Autorização:** funções `aulaDoProfessor`, `turmaDoProfessor`, `tarefaDoProfessor` e `sequenciaDoProfessor` respondem 404 quando o item é de outro professor, e as consultas de lista filtram `professor_id` em `lib/db.js`.
- **RLS:** cada tabela só libera ao dono (`auth.uid()`); aulas com `comunidade = true` são legíveis por qualquer professor logado; `bncc` e `materias` são públicas (só leitura); `cache_ia`, `eventos_ia` e `uso_diario` não têm política, ou seja, ninguém acessa pelo navegador.
- **Chamadas internas:** `worker` e `sympy_comparar` exigem `x-worker-secret` (comparação em tempo constante com `timingSafeEqual`). Em previews protegidos, o cabeçalho `x-vercel-protection-bypass` é enviado quando `VERCEL_AUTOMATION_BYPASS_SECRET` existe.
- **Envio público de resultados:** apelido sem `<` e `>`, até 40 caracteres; acertos não maiores que o total; códigos de erro só no formato `quiz|vf|par|desafio:N`; limite de 300 envios por aula em 10 minutos.
- **XSS:** o DOM é montado com `textContent`; os dados da página interativa entram como JSON escapado (`jsonSeguro` em `public/interativa/montar.js`).
- **Cabeçalhos:** `X-Content-Type-Options: nosniff` e `Referrer-Policy: strict-origin-when-cross-origin` em todas as respostas (`vercel.json`).

## 6. Observabilidade

- Cada chamada de IA vira uma linha em `eventos_ia` (provedor, modelo, tarefa, ok, tempo em ms, erro). A mesma tabela alimenta a ordem dos provedores (`saude_provedores`).
- O uso diário por professor fica em `uso_diario` (`registrar_uso`).
- O progresso de cada geração fica em `tarefas.etapas`, visível ao professor e consultável no banco.
- Erros do servidor vão para o log da função (`console.warn`/`console.error`), visível em **Vercel → Deployments → Functions/Logs**.
- O app mostra no topo os provedores configurados (`GET /v1/status`).
- Não há ferramenta de métricas, alertas ou rastreamento externa configurada no repositório.

## 7. Mapa detalhado de arquivos

Para consulta: procure pela responsabilidade (`grep -i "correção" docs/ARQUITETURA.md`). O resumo está no [guia da IA](../.claude/CLAUDE.md).

| Responsabilidade | Caminho |
|---|---|
| API (única função Vercel, todas as rotas via `rota(MÉTODO,'caminho')`) | `api/r.js` |
| Conferência simbólica de gabarito | `api/sympy_comparar.py` (exige `WORKER_SECRET`) |
| Dados (Supabase **ou** memória `DB_MEMORIA=1`), auth `usuarioDoToken`, `urlSupabase()`, `chaveAmbiente()` | `lib/db.js` |
| Cliente IA servidor: cache sha256, limite diário, saúde dos provedores, retry | `lib/ia.js` |
| Fila/etapas, worker, retomada, chamada ao SymPy | `lib/tarefas.js` |
| HTTP util (corpo ≤800 KB, token, HTML) | `lib/http.js` |
| Validação Zod das entradas (aula, turma, sequência, `GET bncc`) → `ErroEntrada` | `lib/validacao.js` |
| Painel de resultados | `lib/resultados.js` |
| Schema, RLS, RPCs, realtime (idempotente; rodar na ordem) | `supabase/migrations/20261124000000_proff.sql` → `20261125000000_planejamento_detalhado.sql` (`sequencias.detalhes`) → `20261211000000_materias.sql` (tabela `materias`, `etapa`/`materia`/`habilidades`, gatilho `preencher_etapa`) → `20261211000001_bncc_completa.sql` (gerado) → `20261212000000_uso_diario_manaus.sql` (`registrar_uso` no dia de Manaus) |
| Catálogo: etapas (6–9 EF, 1–3 EM), 14 matérias, `parteDisponivel`, `rotuloSerie` | `public/core/catalogo.js` (espelho: tabela `materias`, teste compara) |
| BNCC oficial: 883 habilidades (texto MEC) / consulta `habilidadesDe`, `relevantes`, `infoDoCodigo` | `public/core/bncc-dados.js` (gerado por `scripts/bncc-extrair.py`) / `public/core/bncc.js` (só servidor e testes; navegador usa `GET /v1/bncc`) |
| SQL da BNCC (espelho, teste compara); em 12 partes ≤23 KB para colar no SQL Editor | `node scripts/bncc-sql.js > supabase/migrations/20261211000001_bncc_completa.sql`; `node scripts/bncc-sql.js --max-bytes=22000` → `supabase/bncc-em-partes/` (teste compara) |
| Regras, roteiro e campos da visão por matéria; assuntos sugeridos | `public/core/prompt-base.js`; `public/core/assuntos.js` |
| Provedores/modelos, fallback, `corrigirChaves`, mock | `public/core/llm.js`, `public/core/mock.js` |
| Prompts (`regras(entrada)` por matéria, marca `[materia:id]` p/ mock), níveis | `public/core/prompts.js` |
| Validadores por matéria (estrutura das questões, `[CONFERIR]`, unidades/segurança em Ciências, texto-base em LP, datas/séculos em História/Geografia/Arte, dado com fonte em Geografia/Sociologia, texto em inglês, plano de Ed. Física, equações balanceadas em Química, citação literal em Filosofia/Sociologia, rubrica do ENEM em Redação), mock das matérias liberadas | `public/core/validadores.js`, `public/core/mock-materias.js` |
| Partes da aula por matéria (`secoesDaMateria`: fora de Matemática, Física e Química têm 4 partes, sem "Fórmulas"; slides levam `secaoTitulo`) | `public/core/estrutura.js` |
| Geração/validação (`validarEntrada`, `entradaDaAula`, `conferirProva`, `conferirBncc`) | `public/core/gerador.js` |
| Estrutura de seções da aula | `public/core/estrutura.js` |
| Correção em lote (múltipla escolha, versões A/B), desempenho por habilidade (`q.habilidade` só do plano), sugestões de reforço, painel da turma | `public/core/correcao.js` |
| Discursivas e redação: IA sugere, professor aceita (`estado.correcao.discursivas[numero]`); critérios, níveis e soma por código; nome nunca vai à IA; `sigiloso` = fora do `cache_ia` | `public/core/discursivas.js`, `sugerirCorrecao` (gerador), tela `public/js/views/aula-correcao.js` |
| Cartão-resposta: geometria única em mm para imprimir (SVG) e ler a foto (tudo no navegador, foto não sai do aparelho); saída = linhas da correção em lote | `public/core/cartao.js`, `aula-correcao.js`; fotos simuladas em `test/apoio-cartao.js` |
| Avaliação montada do banco (sorteio por habilidade/dificuldade, sem IA) | `public/core/banco.js`, `public/js/views/aula-banco.js` |
| Imagem no slide `conteudo` (`slide.imagem`): Commons (só licença livre com autor) ou envio; crédito sempre junto na tela e no .pptx; Storage balde `imagens-aulas` criado no 1º envio | `public/core/imagens.js`, `public/js/views/aula-imagens.js`, `db.salvarImagem` |
| Regras puras de UI testáveis: nome de arquivo seguro e slides por aula no localStorage (`arquivos.js`); requisição mais recente vale, erros do polling, estágio da tarefa, tempo que falta (`estimarEspera`) e interface otimista (`criarOtimista`) (`assincrono.js`); normalizar e conferir campos (`campos.js`); última série e matéria (`preferencias.js`); número digitado, retorno do desafio, pares, chave do progresso, limites do gráfico (`jogos.js`, também embutido na página do aluno por `montar.js`: só `export function`) | `public/core/arquivos.js`, `public/core/assincrono.js`, `public/core/campos.js`, `public/core/preferencias.js`, `public/core/jogos.js`; testes em `test/percepcao.test.js` |
| Aula interativa: dados / montagem HTML / runtime | `public/core/interativa.js`, `public/interativa/{montar.js,runtime.js,pagina.css}` |
| LaTeX sem `$` → delimitado | `public/core/latex.js` |
| Provas A/B (embaralhamento por semente) | `public/core/versoes.js` |
| Planejamento do bimestre e anual: `promptPlanejamento`/`promptPlanejamentoAnual`, `validarPlanejamento`/`validarPlanejamentoAnual` (4 bimestres, BNCC sem repetir, `cobertura`), .docx (tabela por bimestre; `ehAnual`) | `public/core/prompts.js`, `public/core/gerador.js`, `public/core/planejamento-docx.js`; telas `telaBimestre`, `telaSequencia` |
| App: login/sessão/fila | `public/js/sessao.js`; HTTP `public/js/api.js`; DOM `public/js/ui.js` |
| Telas | `public/js/views/aula.js`, `public/js/views/listas.js`; rotas em `public/app.js` |
| Slides HTML / PowerPoint | `public/slides-render.js`, `public/slides.html`, `public/pptx.js`, `public/pptx-matematica.js` |
| Modo Apresentar (palco 1280×720 escalado, setas/deslize, contador, anotações `S`, tela cheia `F`, Sair; `#n` na URL) | `public/slides.html` + regras puras `public/core/apresentacao.js` |
| Revisão de fatos dos slides fora de Matemática: etapa opcional `revisao-factual` (2º modelo, `promptRevisaoFactual`, `revisarSlides`) + `anacronismosPossiveis` por código → `slide.revisao` (caixa "⚠ Revisar"; some ao editar o slide) | `public/core/{prompts,gerador,validadores}.js`, `lib/tarefas.js` |
| Listas leves: `CAMPOS_RESUMO_ESTADO` (caminhos JSON do PostgREST, sem baixar `estado`), `resumoAula`, `contarAulasPorTurma` (GET turmas) | `lib/db.js` |
| Textos e plural (`contagem`, `plural`), selo de uso discreto (`seloDeUso`: só ≤15% restante); provedores/cota/versão só em `chaves.html` ("Situação agora") | `public/core/texto.js`, `public/app.js`, `public/chaves.html` |
| Página de apresentação (estática) | `public/conheca/` |
| Página de chaves/config | `public/chaves.html` |
| Servidor local que imita a Vercel | `server.js` |
| Rotas, funções, redirects, headers | `vercel.json` |
| Variáveis de ambiente (modelo) | `.env.example`; guia: `docs/CONFIGURACAO.md` |
| Testes | `test/unidade.test.js`, `test/api.test.js`, `test/test_sympy.py`; e2e `test/e2e/proff.e2e.mjs` (sobe `server.js` demo em porta livre, bloqueia CDNs, pula se não houver Playwright) |
| Celular (≤640 px): abas da aula viram `<select>` "Parte da aula" (`.abas-celular`), menu recolhido em "☰ <tela>" (`.botao-menu`), "Excluir aula" só na `.zona-perigo` com confirmação; botões de ícone com `rotular()` (ui.js); progresso da tarefa `progressoDaTarefa` (assincrono.js) | `public/js/views/aula.js`, `public/app.js`, `public/style.css` |
| Assunto x BNCC da série (aviso não bloqueante na nova aula): `relacaoDoAssunto` (radical de 4 letras), `avisarAssuntoForaDaSerie` (só Fundamental 2, fora do Inglês) | `public/core/bncc.js`; rota `GET bncc?assunto=` |
