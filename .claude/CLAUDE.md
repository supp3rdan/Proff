# CLAUDE.md — guia da IA para o Proff

Gerador de plano de aula, slides (.pptx), avaliação com gabarito e aula interativa: 14 matérias, do 6º ano à 3ª série do EM. Produção: https://proff-math.vercel.app (Vercel + Supabase). Código, UI, commits e respostas em **pt-BR**.

## 0. Onde procurar (leia só o que a tarefa pede)

| Preciso de | Vá em |
|---|---|
| Saber se um bug já aconteceu | `grep -i "<assunto>" docs/ERROS_CORRIGIDOS.md` (faça antes de mexer na área) |
| Arquivo exato de uma função | mapa curto abaixo; completo: `grep -i "<assunto>" docs/ARQUITETURA.md` (§7) |
| Entrada e saída de uma rota, formato de `aulas.estado`, tabelas | `docs/FLUXO_DADOS.md` (§3 e §4) |
| Regra de negócio (RNxx) ou fluxo de tela (UCxx) | `docs/CASOS_DE_USO.md` |
| Env, deploy, erro em produção | `docs/OPERACAO_E_DEPLOY.md`; do zero: `docs/CONFIGURACAO.md` |
| O que está pendente e o que nunca foi testado de verdade | `docs/HANDOFF_SESSAO.md` |

Arquivos grandes: não abrir inteiros, usar `grep -n` e ler o trecho. São eles: `public/core/bncc-dados.js` (gerado), `supabase/bncc-em-partes/`, `public/js/views/{aula,listas}.js`, `public/core/{prompts,gerador,validadores,mock-materias}.js`, `test/unidade.test.js`.

## 1. Comandos

```bash
npm ci && pip install -r requirements.txt
npm run demo                 # sem Supabase nem IA → http://localhost:3000
npm test                     # o mesmo da CI (~1 min): test/*.test.js + Python
node --test test/<arquivo>.test.js      # unidade | percepcao | api | novidades | novidades-api
NODE_PATH=$(npm root -g) npm run e2e    # navegador (Playwright global), fora da CI; E2E_FOTOS=/pasta salva capturas
node --check <arquivo.js>    # não há lint nem typecheck
```

Stack: Node ≥20 ESM, JS puro (sem framework, bundler ou TypeScript); Python 3.12 só em `api/sympy_comparar.py`; Zod 4 no servidor; KaTeX, pptxgenjs 3.12.0, docx 9.8.1 e MathJax por CDN; IA grátis (Groq, Gemini, OpenRouter) com troca automática.

## 2. Arquitetura

Navegador (`public/app.js`, rotas `#/…`) → `/v1/<rota>` → `api/r.js` (única função Node) → `lib/db.js` (Supabase ou memória). Geração = **tarefa em fila** com `etapas`: cada invocação faz um **lote** (até `ETAPAS_PARALELAS` etapas independentes) e chama a próxima pelo `worker`. Prompts e validação ficam em `public/core/`, usados no navegador e no servidor.

| Área | Arquivos |
|---|---|
| Rotas | `api/r.js` (`rota('MÉTODO','caminho', fn)`) |
| Dados, auth, Storage / IA (cache, limite) / fila / entradas Zod | `lib/db.js` / `lib/ia.js` / `lib/tarefas.js` / `lib/validacao.js` |
| Matérias e séries / BNCC | `public/core/catalogo.js` / `bncc.js` (dados gerados em `bncc-dados.js`) |
| Prompts / geração / validadores / IA simulada | `prompts.js`, `prompt-base.js` / `gerador.js` / `validadores.js` / `mock.js`, `mock-materias.js` (em `public/core/`) |
| Slides: estrutura / tela / apresentar / PowerPoint / imagem | `core/estrutura.js` / `slides-render.js` / `slides.html`, `core/apresentacao.js` / `pptx.js` / `core/imagens.js`, `views/aula-imagens.js` |
| Correção: múltipla escolha e painel / discursivas e redação / cartão-resposta | `core/correcao.js` / `core/discursivas.js` / `core/cartao.js`; tela `views/aula-correcao.js` |
| Avaliação: versões A e B / montada do banco | `core/versoes.js` / `core/banco.js`, `views/aula-banco.js` |
| Planejamento bimestral e anual | `core/planejamento-docx.js`, `views/listas.js` |
| Aula interativa do aluno (`/a/:slug`) | `core/interativa.js`, `core/jogos.js`, `public/interativa/` |
| Telas, DOM, sessão | `public/js/views/`, `public/js/ui.js`, `public/js/sessao.js` |
| Banco | `supabase/migrations/` (rodadas à mão, na ordem do nome) |

## 3. Regras

- Rota nova só em `api/r.js`; nunca arquivo novo em `api/`. Erros: `ErroHttp(status)`, `ErroEntrada` (400), `ErroLimite` (429), `ErroLLM` (503).
- Toda função de `db` tem versão Supabase **e** memória, e toda consulta filtra `professor_id`.
- `public/core/*`: sem DOM e sem `node:*`. DOM só com `el()`/`textContent`, **nunca `innerHTML`**; filho opcional com `anexar()` (`append(null)` escreve "null").
- Todo import ou link em `public/` leva `?v=__VERSAO__` (exceto `public/conheca/`).
- Botão assíncrono usa `ocupado()`; carregamento usa `esqueleto()`/`listaCarregando()`; espera longa usa `andamentoDaTarefa()`/`esperaComPrazo()`; campo usa `conferirNaHora()`; ícone sozinho usa `rotular()`; perda de dados pede confirmação (`confirmarPerdas`).
- Tarefa de IA nova: atualizar `mock.js`, senão o demo e os testes quebram. Nunca fixar um único modelo.
- Etapa nova só entra em `EM_PARALELO` se não depender das outras; gravar `estado` na fila (`naFila`).
- IA nunca decide nota nem corrige fato sozinha: sugere, o código confere e o professor aceita. Nome de aluno não vai à IA; texto de aluno usa `sigiloso: true` (fora do cache) e nunca é copiado para outra aula.
- Imagem em slide só com crédito, passando por `limparImagem`.
- Nunca inventar código BNCC, fonte ou citação. Matéria nova: validador antes de liberar a parte em `MATERIAS[].partes`.
- Migration idempotente. `tarefas.tipo` tem CHECK: tipo novo exige migration.
- LaTeX com `$…$`; `R$` é protegido antes do KaTeX.
- Acessibilidade: contraste ≥7:1, `:focus-visible`, `<label>` visível, alvo ≥44 px no celular.
- Depois de escrever arquivo, procurar U+0300–036F, U+2028/2029 e U+200B literais.

**Proibido**
- Chave de IA ou `SUPABASE_SERVICE_ROLE_KEY` no front, em commit ou em `public/`. Ler env do Supabase só por `db.urlSupabase()` / `db.chaveAmbiente()`.
- `npm run build` na árvore de trabalho (reescreve `public/`); commitar `?v=<hash>`; `git checkout -- public` com alterações não salvas.
- Editar `public/conheca/assets/**`. Trocar a stack ou adicionar dependência sem necessidade.
- Claude como autor, coautor ou rodapé em commit/PR. Autor: `Danrley Carvalho dos Santos <49571168+supp3rdan@users.noreply.github.com>`.
- Abrir PR sem pedido; enviar à `main` (publica em produção) sem confirmação do dono.

**Deploy:** a `main` precisa receber um commit novo; avançar para um commit que já virou prévia não publicou. Commit só de `.md` ou `.claude/` não gera deploy. Depois, conferir o site.

## 4. Manter a documentação (no mesmo commit da mudança)

- Aqui só o que vale para quase toda tarefa: **máximo 120 linhas**. Detalhe vai para `docs/`.
- Bug corrigido → linha em `docs/ERROS_CORRIGIDOS.md`. Rota ou `estado` → `FLUXO_DADOS.md`. Regra ou tela → `CASOS_DE_USO.md`. Env → `.env.example`, `OPERACAO_E_DEPLOY.md` e `CONFIGURACAO.md`. Arquivo novo → `ARQUITETURA.md` §7. Pendência → `HANDOFF_SESSAO.md`.
