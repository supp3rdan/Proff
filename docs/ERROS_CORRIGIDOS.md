# Erros já corrigidos (não reintroduzir)

[← README](../README.md) · [Guia da IA](../.claude/CLAUDE.md)

**Não leia inteiro.** Antes de mexer numa área, procure por ela: `grep -i "pptx" docs/ERROS_CORRIGIDOS.md` (ou login, slides, correção, cartão, fila, BNCC, celular…).
Bug novo com causa "de armadilha" vira uma linha: sintoma, causa e regra.

| Sintoma | Causa | Regra |
|---|---|---|
| Gemini 404 (modelo desativado) / 503 | modelo fixo | lista de modelos por provedor + tenta o sugerido pelo erro (`PROVEDORES` em `llm.js`) |
| Timeout Gemini/Groq | modelos "pensando" demais | `reasoning_effort: 'low'` (gpt-oss: `medium` só em matemática) |
| 401 com chave certa | chave OpenRouter na variável do Groq | `corrigirChaves` reconhece prefixo (`gsk_`, `AIza`/`AQ.`, `sk-or-v1-`); fallbacks `GROK_API_SECRET_TRUE`, `API_KEY_GROQ` |
| Navegador usa JS antigo após deploy | cache | `?v=__VERSAO__` em todo import; build troca |
| Imports com `?v=mwvaocy` commitados | build rodado no lugar | ver "Proibido" no CLAUDE.md |
| Edições perdidas | `git checkout -- public` após build | ver "Proibido" no CLAUDE.md; usar cópia/`git stash` |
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
| Turma/bimestre da aula mostravam a escolha que o servidor recusou | o `<select>` não voltava | `criarOtimista` (`assincrono.js`): desfaz, avisa e oferece "Tentar de novo" |
| Tempo estimado crescia enquanto uma etapa demorava e nunca dizia que estourou | média incluía o tempo parado | `estimarEspera` desconta o tempo desde a última etapa; ao estourar, a frase muda |
| Resposta atrasada de uma tela sobrescrevia a tela seguinte | todas desenhavam na mesma `<main>` | `rotear()` dá um contêiner por navegação e descarta o antigo |
| Aviso novo cobria o anterior (e o botão dele) | todo `.toast` fixo no mesmo canto | pilha `.toasts` |

## Armadilhas

- `R$` conflita com delimitador `$`: proteger antes de renderizar (`MARCADOR`) e regex `(?<!R)\$`.
- Supabase: chaves `anon`/`service_role` legadas saem no fim de 2026; nomes das env continuam, valores podem ser `sb_publishable_`/`sb_secret_`.
- Previews da Vercel exigem "Protection Bypass for Automation" para o worker encadear; `APP_URL` só em Production.
- Ambiente de sandbox bloqueia CDNs (KaTeX, Google Fonts, supabase-js): testes de navegador servem KaTeX local; `public/conheca` usa fontes próprias.
- Avançar a `main` para um commit que já virou prévia (fast-forward) não gerou deploy de produção: mesclar com commit próprio (`--no-ff`) e conferir o site. Commit vazio também não serve (`ignoreCommand`).
- `/conheca` precisa da barra final (caminhos relativos): redirect em `vercel.json` e em `server.js`.
- Rolagem suave faz verificadores de foco falharem; só com `prefers-reduced-motion: no-preference`.
- `elemento.append(null)` escreve "null": com itens opcionais use `anexar()` (`ui.js`).
- Grade com `max-height` + item com `min-height` encolhe linhas (texto sobreposto): `grid-auto-rows: max-content`.
- Playwright: `<label>` envolve o `<select>`, então `getByLabel(…, {exact:true})` não casa; localizar por `label.campo:has(> span:text-is("…"))`.
