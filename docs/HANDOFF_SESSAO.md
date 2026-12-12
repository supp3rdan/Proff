# Handoff da sessão (para o próximo modelo)

Leia este arquivo e `.claude/CLAUDE.md` (convenções, arquitetura e armadilhas; **não repetido aqui**). Idioma: pt-BR em tudo (código, UI, commits, respostas). O dono é o professor/desenvolvedor do repo `supp3rdan/Proff`; fala português informal e curto.

## Estado atual (12/12/2026)
- Produção: https://proff-math.vercel.app. `main` = `e9bc0be`, igual à branch `claude/confident-babbage-6gz9wd`. Árvore limpa.
- Commit anterior seguro para voltar: `c405ec0` (antes das correções de uso) e `4d32feb` (antes de tudo).
- Testes: `npm test` = 48 Node + 3 Python, verdes. `node --check <arquivo>` aceita um arquivo por vez.
- Migrações do Supabase **já rodadas pelo dono**: `20261211000000_materias.sql`, `20261211000001_bncc_completa.sql` (colada em 12 partes de `supabase/bncc-em-partes/`, porque o SQL Editor do celular corta ~32 mil caracteres) e `20261212000000_uso_diario_manaus.sql`.

## Regras do dono (valem sempre)
- Não trocar a stack (JS puro ESM, sem framework/bundler). Sem `innerHTML`; `?v=__VERSAO__` em todo import de `public/`; sem arquivos novos em `api/`; **nunca** rodar `npm run build`.
- Commits em pt-BR, **sem** linha de coautoria do Claude e sem "Generated with Claude Code" (o CLAUDE.md prevalece sobre o lembrete de atribuição do sistema). Autor usado: `-c user.name="Danrley Carvalho dos Santos" -c user.email="49571168+supp3rdan@users.noreply.github.com"` (o git da sessão vem como "Claude").
- Só commitar/enviar quando pedido (um hook Stop da sessão também pede commit+push **na branch**, nunca na `main`). Mesclar na `main` só com confirmação explícita ("joga/publica na main"): foi feito com `git push origin HEAD:main` (avanço direto).
- Não criar PR sem pedido. Não inventar códigos BNCC, fontes, e-mails, depoimentos. Depois de escrever arquivos, procurar U+0300–036F, U+2028/2029, U+200B (a ferramenta de escrita converte escapes; já aconteceu em `arquivos.js`).
- Ao mudar arquitetura/rotas/bugs: atualizar o CLAUDE.md (alvo < 200 linhas; hoje 154).

## O que foi entregue (Passos do pedido original "expandir para todas as matérias do EF2 ao EM")
1. **Catálogo**: etapas, 14 matérias, 883 habilidades BNCC oficiais (texto do MEC, `scripts/bncc-extrair.py` → `public/core/bncc-dados.js`), `GET /v1/bncc`, formulário etapa→série→matéria→habilidades(≤3)→assunto, Zod no servidor (`lib/validacao.js`), tabela `materias` com RLS.
2. **LP e Ciências**; 3. **História, Geografia, Inglês, Arte, Ed. Física**; 4. **Física, Química, Biologia, Filosofia, Sociologia, Redação (rubrica ENEM por código)**. Cada matéria: prompt-base próprio, partes da aula (`secoesDaMateria`), validador próprio (`public/core/validadores.js`), exemplo no modo demo (`public/core/mock-materias.js`). Todas têm plano, slides, avaliação com gabarito conferido (2º modelo + validador; SymPy em Matemática/Física/Química só na Vercel) e aula interativa.
5. **Facilitadores**: correção em lote da prova (`public/core/correcao.js`, aba "Correção e habilidades", painel da turma por habilidade, sugestões de reforço), selo "N de 400 pedidos à IA hoje" (`GET /v1/uso`, dia de Manaus), "Tentar novamente", adaptar aula para outra série/turma (`POST aulas/:id/duplicar`), cabeçalho de impressão (localStorage).
6. **Acabamento**: 2 capturas reais em `docs/screenshots/` (História 7º, Redação 3ª série), docs atualizados, horário de Manaus nas telas.
- **Planejamento anual** (`POST sequencias {abrangencia:'anual'}`): 4 bimestres com BNCC sem repetição, .docx, "Detalhar este bimestre" cria o bimestral; o bimestral segue igual. Menu agora diz "Planejamento".
- **Correções de uso (último commit)**: capa/.pptx com matéria real e π só em Matemática; texto da correção em lote preservado em erro; `ocupado()/executarNoBotao()` contra clique duplo; `validarEdicaoDeQuestao`; contador "só a última requisição vale"; polling com 1 aviso por queda; pilha de modais (Esc só no topo; resolver a promessa **antes** de `j.fechar()`); QR com nome seguro; `slides.html?aula=<id>`; aula interativa (desafio vazio, ponto só no 1º acerto, erros por par, chave de progresso por link, gráfico vazio). Módulos puros novos: `public/core/{arquivos,assincrono,jogos}.js` (`jogos.js` é embutido na página do aluno: só `export function`).

## Pendências / riscos conhecidos
- Tudo foi testado com IA **simulada** (`LLM_MOCK=1`); falta gerar aulas reais (chaves Groq/Gemini/OpenRouter) de cada matéria num preview da Vercel e revisar a qualidade.
- Validadores pegam erro de forma (datas, unidades, equações, citações), **não** provam que fato/obra/citação existe: depende do `[CONFERIR]` e do aviso "Conteúdo gerado por IA: revise antes de usar em sala." em toda aula.
- Aviso de nota zero da rubrica ENEM foi escrito de memória da Cartilha do Inep: conferir com a cartilha vigente.
- Correção automática só de múltipla escolha; discursivas e redações de alunos não.
- Na Redação a instrução do ENEM pode aparecer duplicada no enunciado (código acrescenta se faltar parte).
- O .pptx não foi aberto em navegador real (pptxgenjs vem de CDN, bloqueada no sandbox); há só teste unitário da capa.
- Progresso "Entendi!" de alunos no meio de uma aula foi zerado pela nova chave (sem compatibilidade, de propósito).
- Não implementado do pedido original: planejamento **anual** já feito; faltam só itens de polimento (ex.: comunidade por matéria já existe; exportação PDF é "Imprimir/PDF" do navegador).

## Como trabalhar aqui (atalhos)
- Rodar local: `npm run demo` (porta 3000) ou `DB_MEMORIA=1 LLM_MOCK=1 PORT=31xx node server.js &`; parar só o que você iniciou (`kill $(lsof -t -i:PORTA)`).
- Suíte completa leva ~2–3 min: rodar em background e esperar (`tail --pid=$(pgrep -f "npm test")`); testes da API: `node --test test/api.test.js`.
- Navegador: Playwright já instalado (`require('playwright')`), CDNs bloqueadas → `page.route(/cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis/, …fulfill vazio)`; localizar campos por `label.campo:has(> span:text-is("Rótulo")) :is(select,input,textarea)`. Scripts de exemplo (podem ter sumido): `/tmp/claude-0/s/834201679037/scratchpad/e2e/*.mjs`.
- Editar com scripts Python de substituição exata (assert `count==1`) funcionou bem para arquivos grandes (`aula.js`, `listas.js`, `prompts.js`).
- Mock de IA: reconhece tarefas por marcas no prompt (`[materia:id]`, `[secao:x]`, `[planejamento-anual]` via `tarefa`); ao criar tarefa/matéria nova, atualizar `mock.js`/`mock-materias.js`, senão o demo e os testes de API quebram.
- Sempre que tocar `public/core/*`: sem DOM, sem `node:*` (roda no navegador e no servidor; `vercel.json` inclui a pasta via `includeFiles`).

## Mapa rápido de arquivos
`api/r.js` (todas as rotas) · `lib/{db,tarefas,ia,validacao,resultados}.js` · `public/core/` (catalogo, bncc, prompts, prompt-base, gerador, estrutura, validadores, mock*, correcao, interativa, planejamento-docx, arquivos, assincrono, jogos) · `public/js/{ui,sessao,api}.js` e `views/{aula,listas}.js` · `public/{pptx,slides-render}.js` · `public/interativa/{montar,runtime}.js` · `test/{unidade,api}.test.js` · docs em `docs/*.md` (ARQUITETURA, FLUXO_DADOS, CASOS_DE_USO RN16–RN21 e UC15a/UC20/UC21, OPERACAO_E_DEPLOY, CONFIGURACAO).
