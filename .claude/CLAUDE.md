# CLAUDE.md — Proff

Gerador de plano de aula, slides (.pptx), avaliação c/ gabarito e aula interativa, 6º ano EF à 3ª série EM, 14 matérias, todas completas (plano, slides, avaliação, interativa); parte nova só com validador próprio. Produção: https://proff-math.vercel.app (Vercel + Supabase). Idioma do código, UI e commits: **pt-BR**.

## 1. Stack e comandos

| Item | Valor |
|---|---|
| Runtime | Node ≥20 (CI: 22), ESM (`"type": "module"`), JS puro — sem framework, sem bundler, sem TypeScript |
| Python | 3.12 (CI), só `api/sympy_comparar.py`; dep única `sympy==1.14.0` |
| Deps npm | `@supabase/supabase-js` ^2, `@vercel/functions` ^2, `zod` ^4 (só servidor, `lib/validacao.js`); dev: `docx` **9.8.1** e `pptxgenjs` **3.12.0** (só testes; mesmas versões da CDN) |
| Front (CDN) | supabase-js@2 ESM, KaTeX 0.16.11, pptxgenjs 3.12.0, docx 9.8.1 (sob demanda), MathJax, qrcode (apresentação própria, sem Reveal.js) |
| Pacotes | npm (`package-lock.json`) + pip (`requirements.txt`) |
| IA | Groq (Llama 3.3 texto / gpt-oss matemática), Gemini, OpenRouter — APIs grátis, chaves só no servidor |

```bash
npm ci && pip install -r requirements.txt   # instalar
npm run demo        # local sem Supabase e sem IA (DB_MEMORIA=1 LLM_MOCK=1) → http://localhost:3000
npm run dev         # local com .env real (server.js lê .env sem dotenv)
npm test            # node --test test/*.test.js + python unittest (test/test_*.py) — mesmo comando do CI
npm run e2e         # navegador (Playwright do ambiente, NÃO está no package.json): test/e2e/*.e2e.mjs, ~45 s; fora do CI
node --test test/unidade.test.js            # só unidade
node --test test/api.test.js                # só integração da API (modo memória)
npm run test:sympy
node --check <arquivo.js>                   # checagem de sintaxe (não há lint nem typecheck)
```
- `npm run build` = `scripts/build.js`: **reescreve `public/` no lugar** (troca `__VERSAO__` pelo SHA). Só a Vercel roda. Ver §4.
- Deploy: push na `main` → Vercel (produção). Outras branches → preview. CI: `.github/workflows/testes.yml` (só `npm test`).
- SymPy não roda no `server.js` local (responde 501); a conferência local usa só o 2º modelo.

## 2. Arquitetura

Fluxo: navegador (`public/app.js`, rotas `#/…`) → `fetch /v1/<rota>` com Bearer do Supabase Auth → `vercel.json` reescreve para `api/r.js?rota=` → `lib/db.js` (Supabase service_role, filtro `professor_id` + RLS). Geração = **tarefa em fila**: `iniciarTarefa` cria linha em `tarefas` com `etapas`; 1 **lote** por invocação (`proximoLote`: até `ETAPAS_PARALELAS` etapas independentes juntas); encadeia via `POST worker` (`x-worker-secret`) + `waitUntil`; front acompanha por realtime + polling 3 s (`acompanharTarefa`). Prompts/validação ficam em `public/core/` (compartilhado navegador ↔ servidor).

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
| Regras puras de UI testáveis: nome de arquivo seguro e slides por aula no localStorage (`arquivos.js`); requisição mais recente vale, campo só com espaços, erros do polling, estágio da tarefa (`assincrono.js`); número digitado, retorno do desafio, pares, chave do progresso, limites do gráfico (`jogos.js`, também embutido na página do aluno por `montar.js`: só `export function`) | `public/core/arquivos.js`, `public/core/assincrono.js`, `public/core/jogos.js` |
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

Aula: `POST aulas` `{etapa, serie, materia, habilidades≤3, assunto, …}` (sem etapa/matéria = série → etapa, Matemática); `POST aulas/:id/gerar` 409 se `!parteDisponivel`. `GET bncc?materia&serie` (público; `&assunto=` → só `relacao {pontos, codigos, avisar, outrasSeries}`). Filtros `?materia=&serie=` em `aulas`, `questoes` (+`habilidade`, `nivel` fácil/médio/difícil), `comunidade`. `POST turmas` `{nome, etapa, serie, materias[]}`. `POST aulas/:id/duplicar` `{nivel, serie, turma_id}` (outra série/nível → novo plano; habilidades fora da série saem). `POST aulas/:id/correcao` `{texto}` (Zod; "Nome (B): A C B" por linha; `""` apaga) → `estado.correcao`; nova prova/versão B/edição da prova zera a correção (múltipla escolha e discursivas). `POST aulas/:id/correcao/discursivas` `{numero, respostas[≤10; redação 1], segunda}` sugere; `PATCH` `{numero, notas:[{nome, nota 0–1}]}` aceita; `…/apagar` `{numero}`; 409 com geração ativa. `POST aulas/:id/questoes-do-banco` `{ids[≤30], substituir}`. `POST aulas/:id/imagem` `{dados base64 ≤500 KB}` → `{url}`. `GET turmas/:id/painel` +`habilidades`. `GET uso` → `{usadas, limite, restantes, dia}` (dia de Manaus, `db.diaDeHoje`).

Bimestre: `POST sequencias` `{etapa, serie, materia, …}` (etapas `sequencia` → `planejamento` opcional), `POST sequencias/:id/detalhar` (só `planejamento`), `PATCH sequencias/:id` (cabeçalho professor/escola/turma em `detalhes.cabecalho`). `detalhes.planejamento` = ementa, habilidades (só lista oficial da matéria/série), objetivos, conteúdos, competências (+`area_competencias`, `competencias_especificas_texto` oficial no EM), avaliação. Anual: `POST sequencias` `{abrangencia:'anual', …}` (sem bimestre; etapa única `planejamento-anual`; sem coluna nova: `detalhes.abrangencia`, `detalhes.planejamento_anual.bimestres[1..4]`); `detalhar` refaz o anual; `POST sequencias/:id/bimestre` `{bimestre}` cria a sequência bimestral (`detalhes.origem_anual`, `habilidades_do_ano` vão primeiro no prompt; repetir devolve a existente via `bimestres_criados`).

Rotas sem login: `status`, `login-demo` (só memória), `bncc`, `publica/:slug` (+`/resultado`), `worker` (segredo). Página do aluno: `/a/:slug`.

Env: `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable `sb_publishable_…` ou legada), `SUPABASE_SERVICE_ROLE_KEY` (secret `sb_secret_…`), `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `WORKER_SECRET`, `APP_URL`, `LIMITE_DIARIO` (400), `ETAPAS_PARALELAS` (3, de 1 a 5), `LLM_TIMEOUT_MS` (90000), `*_MODEL`, `VERCEL_AUTOMATION_BYPASS_SECRET`; dev: `DB_MEMORIA`, `LLM_MOCK`, `FILA_HTTP`, `PORT`.

## 3. Convenções e restrições

- Nomes, mensagens e comentários em português; erros ao usuário em pt-BR, curtos.
- Erros: lançar `ErroHttp(status)` / `ErroEntrada` (400) / `ErroLimite` (429) / `ErroLLM` (503); `api/r.js` converte; resto → 500 genérico.
- Nova rota = `rota(...)` em `api/r.js` (limite de funções do plano grátis). Não criar arquivos novos em `api/`.
- Toda consulta de dado do professor filtra `professor_id` em `lib/db.js` (RLS é a 2ª barreira). Toda função de `db` tem implementação Supabase **e** memória.
- `public/core/*` roda no navegador e no Node: sem DOM, sem `node:*`. Arquivos lidos pela função via `includeFiles` (`vercel.json`); `montar.js` recebe `lerArquivo`.
- DOM só por `el()`/`textContent`; **nunca `innerHTML`**. JSON embutido em HTML via `jsonSeguro`.
- Todo import/link em `public/` leva `?v=__VERSAO__` (exceto `public/conheca/`).
- LaTeX: prompts pedem `$…$`/`$$…$$` e barra invertida dobrada no JSON; render protege `R$` antes do KaTeX.
- Migration idempotente (`if not exists`, `create or replace`, `drop constraint if exists` + `add`); BNCC/matérias mudam no código e o SQL é regenerado (teste compara).
- Matéria nova ou parte liberada: prompt-base + validador próprio **antes** de incluir a parte em `MATERIAS[].partes`. Nunca inventar código BNCC: só `bncc-dados.js`.
- Aula/questão sem `materia` (antiga) = Matemática; etapa sai da série (`etapaDaSerie`).
- Acessibilidade mínima: texto ≥7:1 (`--suave #465260`; laranja de texto `--laranja-texto`), `:focus-visible` visível, campos com `<label>` visível, alvos ≥44 px no celular.

**Proibido**
- Chave de IA ou `SUPABASE_SERVICE_ROLE_KEY` no front, em commit ou em `public/`. Ler env de Supabase direto: usar `db.urlSupabase()` / `db.chaveAmbiente()`.
- Rodar `npm run build` na árvore de trabalho; `git checkout -- public` com alterações não commitadas.
- Commitar `?v=<hash>` concreto no lugar de `__VERSAO__`.
- Editar `public/conheca/assets/**` (kit da taste-skill, MIT) — mudar só `public/conheca/index.html`.
- Fixar um único modelo de IA; adicionar framework/bundler/dependência sem necessidade.
- Commits/PRs com Claude como autor/coautor ou rodapé "Generated with Claude Code" (identidade do dono do repo).
- Mesclar na `main` sem confirmação do usuário quando ele pedir branch de teste.

## 4. Correções já feitas (não reintroduzir)

| Sintoma | Causa | Regra |
|---|---|---|
| Gemini 404 (modelo desativado) / 503 | modelo fixo | lista de modelos por provedor + tenta o sugerido pelo erro (`PROVEDORES` em `llm.js`) |
| Timeout Gemini/Groq | modelos "pensando" demais | `reasoning_effort: 'low'` (gpt-oss: `medium` só em matemática) |
| 401 com chave certa | chave OpenRouter na variável do Groq | `corrigirChaves` reconhece prefixo (`gsk_`, `AIza`/`AQ.`, `sk-or-v1-`); fallbacks `GROK_API_SECRET_TRUE`, `API_KEY_GROQ` |
| Navegador usa JS antigo após deploy | cache | `?v=__VERSAO__` em todo import; build troca |
| Imports com `?v=mwvaocy` commitados | build rodado no lugar | ver Proibido |
| Edições perdidas | `git checkout -- public` após build | ver Proibido; usar cópia/`git stash` |
| Script da interativa quebrado | U+2028 literal em regex (`montar.js`) | usar escape `\u2028`, nunca o caractere |
| `\frac` virou form feed no mock | `\f` em string | barras de LaTeX dobradas em strings JS/Python |
| Login: "Invalid path specified in request URL" | `SUPABASE_URL` com `/rest/v1/`, barra ou link do painel | `urlSupabase()` normaliza; teste em `unidade.test.js` |
| Fórmula aparece crua (`\frac{f_i}{N}`) | IA escreveu LaTeX sem `$` | `delimitarLatex` em `renderizarMatematica`, runtime da interativa e `segmentar` (pptx); regra no prompt |
| `0,25` vira `0, 25` no KaTeX | vírgula decimal | `delimitarLatex` troca por `{,}` |
| "Criar conta" não faz nada | Supabase não acusa e-mail existente | `identities.length === 0` → avisar; erros traduzidos em `traduzirErro` |
| Conta criada não entra | "Confirm email" ligado + SMTP grátis limitado | documentado em `docs/CONFIGURACAO.md`; fluxo "Esqueci / criar senha" + botão **Senha** |
| Evento de recuperação perdido | `onAuthStateChange` registrado depois de `getSession` | registrar listener antes; checar `type=recovery` na URL |
| 404 ao trocar de professor | hash de aula do outro mantido | `Sair` faz `history.replaceState(…'#/aulas')` |
| Página rola para o lado no celular | `table.tabela` larga | `display:block; overflow-x:auto` ≤760 px |
| .docx com entradas de pasta no ZIP (falha no OneDrive/SharePoint) | `docx` (JSZip) grava pastas | `removerPastasDoZip` antes do download; teste em `unidade.test.js` |
| `\u0300-\u036f` virou caractere literal ao escrever arquivo | ferramenta de escrita interpreta escapes | depois de escrever, procurar U+0300–036F/U+2028/U+200B no repo |
| Coluna `sequencias.detalhes` ausente em banco antigo | migration nova não rodada | `ErroBancoDesatualizado` (503 com instrução); criação de sequência continua sem a coluna |
| Limite diário virava às 21h de Manaus | `current_date` em UTC no `registrar_uso` | dia de `America/Manaus` (migration `20261212…` e `diaDeHoje`) |
| `unterminated quoted string` ao colar a BNCC no SQL Editor | colagem de 268 KB cortada pelo navegador (~32 mil caracteres) | rodar as partes de `supabase/bncc-em-partes/`; migration grande nova → gerar também em partes |
| Capa dos slides/.pptx dizia "MATEMÁTICA … ENSINO MÉDIO" e `π` em toda matéria | texto e símbolo fixos | `rotuloDaCapa`, `ehMatematica` (catalogo.js); `capa.materia` |
| Correção em lote apagava o texto colado quando havia linhas erradas | `desenharAba()` reescrevia a caixa com as respostas salvas | `t.rascunhoCorrecao` + `textoDaCaixaDeCorrecao` |
| Clique duplo criava aula/turma/versões em dobro | botão assíncrono sem trava | `ocupado('Salvando…', fn)` / `executarNoBotao` (ui.js); sem texto de carregando quando o rótulo muda sozinho (curtir) |
| Habilidades da BNCC de outra matéria apareciam depois de trocar a escolha rápido | respostas fora de ordem | `criarContadorDeRequisicoes` (só a última vale; também na busca de aulas) |
| Toast de erro a cada 3 s com a rede fora; polling não parava com 401/404 | `acompanharTarefa` avisava em todo erro | `criarControleDeErros` (1 aviso por queda; para em 401/404); `api()` põe `erro.status` |
| Esc deixava listener e `confirmar()`/`perguntar()` pendurados; Esc fechava todos os modais | listener por janela; promessa só resolvia pelos botões | pilha `criarPilha`, `aoFechar` (resolva a promessa ANTES de `j.fechar()`) |
| Desafio com campo vazio valia 0; clique sem resposta não dizia nada | `Number('')` é 0 | `lerNumeroDigitado` + `mensagemDeEntradaInvalida`; ponto só no acerto de primeira, dito na tela |
| Aulas de mesmo título e dia dividiam o progresso do aluno | chave `título:data` | `chaveDoProgresso` usa o link da aula |
| Clique duplo em "Criar conta"/"link por e-mail" mandava 2 e-mails (estoura o SMTP grátis) | botões do login livres durante o pedido | `travar()` em `telaLogin` (um pedido por vez; e-mail aparado) |
| Trocar questão/criar versões A-B/adicionar do banco: a aba Correção seguia mostrando a correção apagada no servidor | estado local não limpo; sem aviso | `perdasAoMudarGabarito` + `confirmarPerdas`; zerar `estado.correcao` e `t.rascunhoCorrecao` |
| Leitor de tela relia a página inteira a cada redesenho | `aria-live` na `<main>` | sem `aria-live` na main (avisos usam `role="status"`); link "Pular para o conteúdo" foca `#app` por JS (href `#app` trocaria a rota) |
| `npm test` passaria a rodar o e2e lento | `node --test` sem argumentos descobre todo `.js/.mjs` em `test/` | `npm test` = `node --test test/*.test.js`; e2e em `test/e2e/*.e2e.mjs` via `npm run e2e` (`node --test` não aceita pasta) |
| Instrução do ENEM duplicada no enunciado da Redação | faltando uma parte, `prepararRedacao` colava o bloco inteiro | `instrucaoQueFalta` acrescenta só as partes que faltam (idempotente) |
| Aviso "assunto fora da BNCC" daria alarme falso em 24% dos assuntos do Médio | BNCC do EM é por área e genérica; radical de 5 letras não casa "função/funções" | aviso só no Fundamental 2 (fora do Inglês), radical de 4 letras; teste mede alarme falso < 3% nos assuntos sugeridos |
| Validador de datas ignorava frases com "ac" ("aconteceu") | regex `a\.?\s?C` com `i` | exigir `a.C.` com pontos e `\b` |
| Apresentar: título branco sobre branco, 17 slides empilhados, sem botões | dependia do Reveal.js da CDN (sem ele, nem fundo nem navegação) | apresentação própria (`apresentacao.js`), sem CDN; fundo da capa/seção no CSS do `.palco` |
| "Cannot add postgres_changes callbacks … after subscribe()" e 1ª carga presa em "Gerando…" | `supabase.channel()` devolve o canal já inscrito de mesmo nome | nome único por inscrição (`tarefa-<id>-<n>`), `try/catch`; polling segue |
| Listas levavam ~30 s | `select('*')` baixava o `estado` inteiro (slides, prova, interativa) de cada aula | `CAMPOS_RESUMO_ESTADO`; fallback para `estado` se o PostgREST recusar |
| Aviso de data falso para o ano de publicação de uma fonte ("Atlas…, 2020") | `problemasDeDatas` lia citações e referências | `semCitacoes` + referências fora de `avisosDoPlano` |
| Slides com anacronismo/erro factual ("mercado de ações" no feudalismo; população cresce no séc. XIV) | sem revisão de fatos | regra no prompt de História + etapa `revisao-factual` + `anacronismosPossiveis`; só marca para revisar, nunca corrige sozinho |
| Copiar aula da comunidade (ou duplicar) levava os nomes e respostas dos alunos | o `estado` inteiro era copiado | `correcao: null` em `comunidade/:id/usar` e `duplicar`; teste em `novidades-api.test.js` |
| Etapas em paralelo apagariam o trabalho uma da outra | cada gravação leva o `estado` inteiro | gravar só por `naFila` (`criarFila`); etapa nova só entra em `EM_PARALELO` se não depender das outras |
| Leitor achava um "cartão" falso formado por bolinhas pintadas | quadrados e círculos pintados se parecem | tamanho dos cantos + marca de orientação conferidos; o que está dentro de um cartão lido sai da busca |
| "1 criadas" | plural fixo | `contagem()` de `texto.js` |

**Armadilhas**
- `R$` conflita com delimitador `$`: proteger antes de renderizar (`MARCADOR`) e regex `(?<!R)\$`.
- Supabase: chaves `anon`/`service_role` legadas saem no fim de 2026; nomes das env continuam, valores podem ser `sb_publishable_`/`sb_secret_`.
- Previews da Vercel exigem "Protection Bypass for Automation" para o worker encadear; `APP_URL` só em Production.
- Ambiente de sandbox bloqueia CDNs (KaTeX, Google Fonts, supabase-js): testes de navegador servem KaTeX local; `public/conheca` usa fontes próprias.
- Avançar a `main` para um commit que já virou prévia (fast-forward) não gerou deploy de produção: mesclar com commit próprio (`--no-ff`) e conferir o site. Commit vazio também não serve (`ignoreCommand`).
- `/conheca` precisa da barra final (caminhos relativos): redirect em `vercel.json` e em `server.js`.
- Rolagem suave faz verificadores de foco falharem; só com `prefers-reduced-motion: no-preference`.
- Teste e2e de navegador (`e2e_vercel.py`) **não está no repositório**.
- `elemento.append(null)` escreve "null": com itens opcionais use `anexar()` (`ui.js`).
- Grade com `max-height` + item com `min-height` encolhe linhas (texto sobreposto): `grid-auto-rows: max-content`.
- Playwright: `<label>` envolve o `<select>`, então `getByLabel(…, {exact:true})` não casa; localizar por `label.campo:has(> span:text-is("…"))`.

## 5. Manutenção deste arquivo

Ao terminar tarefa que mude arquitetura, comandos, rotas/contratos da API, env, dependências, schema ou que corrija bug não trivial: atualizar a seção correspondente aqui, no mesmo formato telegráfico (linha de tabela ou item curto), removendo o que ficou obsoleto. Bug novo → linha em §4 `Sintoma | Causa | Regra`. Não duplicar o README; manter este arquivo curto (alvo < 200 linhas).

Local: `.claude/CLAUDE.md` (fora do deploy). Commits que só mexem em `.claude/` ou `*.md` não geram deploy (`ignoreCommand` em `vercel.json`).
