# Operação e deploy

[← README](../README.md) · [Arquitetura](ARQUITETURA.md) · [Fluxo de dados](FLUXO_DADOS.md) · [Casos de uso](CASOS_DE_USO.md)

Passo a passo de configuração do zero (Supabase, Vercel, URLs de login): **[CONFIGURACAO.md](CONFIGURACAO.md)**. Este documento descreve o ciclo de vida e a operação.

## 1. Ciclo de vida

```mermaid
flowchart LR
  DEV["Desenvolvedor<br/>npm run demo e npm test"]
  GH["GitHub<br/>supp3rdan/Proff"]
  CI["GitHub Actions<br/>workflow Testes"]
  VB["Vercel build<br/>node scripts/build.js"]
  PREV["Preview<br/>branches e PRs"]
  PROD["Produção<br/>branch main"]
  SB[("Supabase<br/>migration aplicada à mão")]

  DEV -->|"git push"| GH
  GH -->|"push e pull request"| CI
  GH -->|"webhook"| VB
  VB -->|"outra branch"| PREV
  VB -->|"main"| PROD
  PREV --> SB
  PROD --> SB
```

| Etapa | Onde | O que faz |
|---|---|---|
| Testes | `.github/workflows/testes.yml` | Em todo push e PR: Node 22, Python 3.12, `npm ci`, `pip install -r requirements.txt`, `npm test`. Não faz deploy. |
| Decisão de build | `vercel.json` → `ignoreCommand` | Pula o deploy quando o commit só muda `.claude/` ou arquivos `.md` |
| Build | `vercel.json` → `buildCommand: node scripts/build.js` | Troca `__VERSAO__` pelos 7 primeiros caracteres do commit (`VERCEL_GIT_COMMIT_SHA`) nos `.js`, `.html` e `.css` de `public/` |
| Saída estática | `outputDirectory: public` | Tudo em `public/` é servido como arquivo |
| Funções | `api/r.js` (Node, `maxDuration` 300 s, inclui `public/core/**`, `public/interativa/**`, `lib/**`); `api/sympy_comparar.py` (Python, 30 s, `requirements.txt`) | API e conferência simbólica |
| Reescritas | `/v1/:rota*` → `/api/r?rota=:rota*`; `/a/:slug` → `/api/r?rota=publica/:slug` | Endereços curtos da API e da aula do aluno |
| Redirecionamento | `/conheca` → `/conheca/` (permanente) | Caminhos relativos da apresentação |
| Banco | `supabase/migrations/`, nesta ordem: `20261124000000_proff.sql`, `20261125000000_planejamento_detalhado.sql`, `20261211000000_materias.sql` (matérias, etapa/matéria/habilidades em aulas, turmas, sequências e questões), `20261211000001_bncc_completa.sql` (883 habilidades com texto oficial) e `20261212000000_uso_diario_manaus.sql` (o limite diário vira à meia-noite de Manaus) | Rodados à mão no SQL Editor do Supabase; todos podem ser rodados de novo. Dados antigos viram Matemática na etapa da série |
| BNCC | `scripts/bncc-extrair.py` → `public/core/bncc-dados.js`; `node scripts/bncc-sql.js > supabase/migrations/20261211000001_bncc_completa.sql` | Só quando a BNCC oficial mudar; o teste "BNCC e matérias do código são as mesmas do SQL" acusa diferença |

**Containerização:** não há. O projeto não tem Dockerfile nem docker-compose; o ambiente de execução é o da Vercel (funções serverless) e, localmente, `node server.js`.

> ⚠️ Não rode `npm run build` na pasta de trabalho: ele **reescreve `public/` no lugar** e os endereços passam a ter uma versão fixa. Se rodar sem querer, desfaça com `git restore public` **só se não houver alterações suas** em `public/`.

## 2. Variáveis de ambiente

Modelo: [`.env.example`](../.env.example). Local: copie para `.env` (o `server.js` lê sem dependências e não sobrescreve variáveis já definidas). Na Vercel: **Settings → Environment Variables**.

| Variável | Obrigatória | Descrição | Exemplo seguro |
|---|---|---|---|
| `SUPABASE_URL` | sim (produção) | Endereço do projeto; o servidor limpa barra final e caminhos (`urlSupabase()`) | `https://abcdefgh.supabase.co` |
| `SUPABASE_ANON_KEY` | sim (produção) | Chave pública, entregue ao navegador por `GET /v1/status` | `sb_publishable_xxxxxxxx` |
| `SUPABASE_SERVICE_ROLE_KEY` | sim (produção) | Chave secreta, só no servidor; ignora RLS | `sb_secret_xxxxxxxx` |
| `GROQ_API_KEY` | ao menos uma chave de IA | Groq (texto e matemática) | `gsk_xxxxxxxx` |
| `GEMINI_API_KEY` | ao menos uma chave de IA | Gemini | `AIzaxxxxxxxx` |
| `OPENROUTER_API_KEY` | ao menos uma chave de IA | OpenRouter (modelos gratuitos) | `sk-or-v1-xxxxxxxx` |
| `WORKER_SECRET` | sim (produção) | Protege o worker da fila e a função SymPy | texto aleatório de 40+ caracteres (`openssl rand -hex 32`) |
| `APP_URL` | recomendada, só em Production | Endereço usado pela fila para chamar a si mesma; nos previews vale `VERCEL_URL` | `https://proff-math.vercel.app` |
| `VERCEL_AUTOMATION_BYPASS_SECRET` | nos previews protegidos | Criada pela Vercel ao ativar "Protection Bypass for Automation" | (gerada pela Vercel) |
| `ETAPAS_PARALELAS` | não | Etapas de geração ao mesmo tempo (1 a 5) | `3` |
| `LIMITE_DIARIO` | não | Pedidos à IA por professor por dia | `400` |
| `LLM_TIMEOUT_MS` | não | Tempo limite por chamada de IA | `90000` |
| `GROQ_MODEL`, `GEMINI_MODEL`, `OPENROUTER_MODEL` | não | Força um modelo; vazio usa as listas de `public/core/llm.js` | vazio |
| `IA_ESPERA_MS` | não | Espera antes da nova tentativa quando todos os provedores falham | `4000` |
| `DB_MEMORIA` | só desenvolvimento | `1` = banco em memória e login de demonstração | `1` |
| `LLM_MOCK` | só desenvolvimento | `1` = IA simulada (`public/core/mock.js`) | `1` |
| `FILA_HTTP` | só testes | `1` = encadeia a fila por HTTP também no modo memória | `1` |
| `PORT` | só local | Porta do `server.js` | `3000` |

Nomes alternativos aceitos por compatibilidade (`lib/ia.js`): `GROK_API_SECRET_TRUE` para o Groq e `API_KEY_GROQ` para o OpenRouter. Chaves coladas na variável errada são reconhecidas pelo prefixo (`corrigirChaves`).

## 3. Execução local

```bash
npm ci
pip install -r requirements.txt   # só para os testes Python
npm run demo                      # sem Supabase e sem IA → http://localhost:3000
cp .env.example .env && npm run dev   # com Supabase e chaves reais
npm test
```

`server.js` serve `public/`, imita as reescritas `/v1/*` e `/a/:slug`, redireciona pastas sem barra final e responde 501 em `/api/sympy_comparar` (a conferência fica só com a IA).

## 4. Monitoramento

| O que olhar | Onde |
|---|---|
| Erros das funções | Vercel → Deployments → (deploy) → Logs |
| Saúde dos provedores de IA | tabela `eventos_ia` (ou `select * from saude_provedores(30)`) |
| Uso por professor | tabela `uso_diario` |
| Gerações travadas | `select id, tipo, status, etapas, atualizado_em from tarefas where status in ('pendente','rodando')` |
| Provedores ativos | topo do app, ou `GET /v1/status` |

Limpeza opcional comentada no fim da migration: apagar `eventos_ia` e `cache_ia` antigos de tempos em tempos (não há rotina automática).

## 5. Solução de problemas

| Mudou na versão de 23/12/2026 | O que saber |
|---|---|
| Várias partes falham com 429 "por minuto" | `ETAPAS_PARALELAS=1` na Vercel e Redeploy |
| Erro "Armazenamento: …" ao enviar imagem | Conferir `SUPABASE_SERVICE_ROLE_KEY` e, no painel do Supabase, Storage → balde `imagens-aulas` (público, criado no 1º envio) |
| `main` atualizada, mas o site continua antigo | O commit já tinha virado prévia: enviar um commit novo que mude algo além de `.md`, ou promover a prévia no painel da Vercel |

### Geral

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| "O servidor do Proff não respondeu" ao abrir o site | Função com erro ou variáveis faltando | Ver os logs da Vercel; conferir `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |
| Login mostra "Invalid path specified in request URL" | `SUPABASE_URL` com caminho extra | Deixar só `https://xxxx.supabase.co` (o servidor já limpa, mas confira em `GET /v1/status`) |
| Conta criada não consegue entrar | "Confirm email" ligado e e-mail não chegou (limite do SMTP gratuito) | Desligar em Authentication → Sign In / Providers → User Signups, ou configurar SMTP próprio |
| "E-mail ou senha incorretos" para quem entrou por link | Conta sem senha | Usar **Esqueci / criar senha** ou o botão **Senha** depois de entrar |
| Link de login ou recuperação volta para endereço errado | Site URL ou Redirect URLs do Supabase | Authentication → URL Configuration ([CONFIGURACAO.md](CONFIGURACAO.md), item 3) |
| Topo mostra "IA não configurada" | Nenhuma chave de IA no ambiente | Cadastrar ao menos uma chave e fazer **Redeploy** |
| Geração parada em uma etapa | Worker não conseguiu chamar a próxima execução (sem `APP_URL`/`WORKER_SECRET`, preview protegido) | Conferir `WORKER_SECRET`, `APP_URL` e o bypass nos previews; reabrir a aula retoma a tarefa (`retomarSeParada`) |
| Etapa com erro 401 ou "chave" | Chave inválida ou na variável errada | Conferir o prefixo da chave e a variável |
| Erro 429 "Limite diário" | Professor passou de `LIMITE_DIARIO` | Esperar o dia seguinte ou aumentar a variável |
| Erros 503 ou "demorou" em várias etapas | Provedor instável ou modelo desativado | O sistema troca sozinho; ver `eventos_ia`; adicionar outra chave de provedor |
| Gabarito com método só "ia" em produção | SymPy falhou ou `WORKER_SECRET` diferente | Ver logs de `api/sympy_comparar.py` |
| Fórmulas aparecem como texto | KaTeX da CDN não carregou | Conferir acesso ao jsDelivr (bloqueadores, rede da escola) |
| Navegador mostra versão antiga | Cache | Recarregar; conferir se o build trocou `__VERSAO__` |
| Aluno vê "Esta aula não está mais disponível" | Aula despublicada, excluída ou sem jogos | Gerar a aula interativa e ativar o link de novo |
| Link do aluno pede login da Vercel | Proteção de previews | Usar o link de produção |
| Login diz "O serviço de login não respondeu" | Projeto do Supabase pausado (pouca atividade no plano gratuito) ou reiniciando | Painel do Supabase → projeto → Resume project; o endereço leva alguns minutos para voltar |
| "O banco de dados precisa ser atualizado" no bimestre | Coluna `sequencias.detalhes` não existe | Rodar `supabase/migrations/20261125000000_planejamento_detalhado.sql` no SQL Editor |
| `unterminated quoted string` ao rodar `20261211000001_bncc_completa.sql` no SQL Editor (principalmente pelo celular) | A colagem de um arquivo de 268 KB é cortada no meio pelo navegador (perto de 32 mil caracteres): o arquivo do repositório está certo | Rodar, no lugar dele, as 12 partes de `supabase/bncc-em-partes/` (uma colagem por parte, em qualquer ordem, depois de `20261211000000_materias.sql`); o resultado é o mesmo. Pelo computador, ou pelo Supabase CLI, o arquivo inteiro funciona |
| "O banco de dados precisa ser atualizado: rode …20261211000000_materias.sql" | Colunas `etapa`, `materia`, `materias` ou `habilidades` (ou a tabela `materias`) não existem | Rodar `20261211000000_materias.sql` e depois `20261211000001_bncc_completa.sql` no SQL Editor |
| Slides, avaliação ou interativa "em breve" | A matéria ainda não tem validador próprio (só pode ocorrer se uma parte for retirada de `partes` no catálogo; hoje todas as matérias têm todas as partes) | Comportamento esperado; Matemática tem todas as partes |
| "Não foi possível carregar o gerador de .docx" | CDN jsDelivr bloqueada | Conferir a rede; o arquivo vem de `cdn.jsdelivr.net/npm/docx@9.8.1` |
