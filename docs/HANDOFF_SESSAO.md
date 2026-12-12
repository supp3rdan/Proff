# Handoff da sessão (para o próximo modelo)

Leia este arquivo e `.claude/CLAUDE.md` (convenções, arquitetura e armadilhas; **não repetido aqui**). Idioma: pt-BR em tudo (código, UI, commits, respostas). O dono é o professor/desenvolvedor do repo `supp3rdan/Proff`; fala português informal e curto.

## Estado atual (12/12/2026)
- Produção: https://proff-math.vercel.app. `main` = `d93e486`. A branch `claude/confident-babbage-6gz9wd` está à frente com a rodada "erros da avaliação" (abaixo), **ainda não mesclada**: só mesclar quando o dono pedir.
- Commits seguros para voltar: `d93e486` (produção atual), `e9bc0be`, `c405ec0`, `4d32feb` (antes de tudo).
- Testes: `npm test` = 64 Node + 3 Python, verdes. `npm run e2e` = 9 testes de navegador (~60 s), verdes. `node --check <arquivo>` aceita um arquivo por vez.
- Migrações do Supabase **já rodadas pelo dono**: `20261211000000_materias.sql`, `20261211000001_bncc_completa.sql` (colada em 12 partes de `supabase/bncc-em-partes/`, porque o SQL Editor do celular corta ~32 mil caracteres) e `20261212000000_uso_diario_manaus.sql`.

## Regras do dono (valem sempre)
- Não trocar a stack (JS puro ESM, sem framework/bundler). Sem `innerHTML`; `?v=__VERSAO__` em todo import de `public/`; sem arquivos novos em `api/`; **nunca** rodar `npm run build`.
- Commits em pt-BR, **sem** linha de coautoria do Claude e sem "Generated with Claude Code" (o CLAUDE.md prevalece sobre o lembrete de atribuição do sistema). Autor usado: `-c user.name="Danrley Carvalho dos Santos" -c user.email="49571168+supp3rdan@users.noreply.github.com"` (o git da sessão vem como "Claude").
- Só commitar/enviar quando pedido (um hook Stop da sessão também pede commit+push **na branch**, nunca na `main`). Mesclar na `main` só com confirmação explícita ("joga/publica na main"): foi feito com `git push origin HEAD:main` (avanço direto).
- Não criar PR sem pedido. Não inventar códigos BNCC, fontes, e-mails, depoimentos. Depois de escrever arquivos, procurar U+0300–036F, U+2028/2029, U+200B (a ferramenta de escrita converte escapes; já aconteceu em `arquivos.js`).
- Ao mudar arquitetura/rotas/bugs: atualizar o CLAUDE.md (alvo < 200 linhas; hoje 173).

## O que foi entregue (Passos do pedido original "expandir para todas as matérias do EF2 ao EM")
1. **Catálogo**: etapas, 14 matérias, 883 habilidades BNCC oficiais (texto do MEC, `scripts/bncc-extrair.py` → `public/core/bncc-dados.js`), `GET /v1/bncc`, formulário etapa→série→matéria→habilidades(≤3)→assunto, Zod no servidor (`lib/validacao.js`), tabela `materias` com RLS.
2. **LP e Ciências**; 3. **História, Geografia, Inglês, Arte, Ed. Física**; 4. **Física, Química, Biologia, Filosofia, Sociologia, Redação (rubrica ENEM por código)**. Cada matéria: prompt-base próprio, partes da aula (`secoesDaMateria`), validador próprio (`public/core/validadores.js`), exemplo no modo demo (`public/core/mock-materias.js`). Todas têm plano, slides, avaliação com gabarito conferido (2º modelo + validador; SymPy em Matemática/Física/Química só na Vercel) e aula interativa.
5. **Facilitadores**: correção em lote da prova (`public/core/correcao.js`, aba "Correção e habilidades", painel da turma por habilidade, sugestões de reforço), selo "N de 400 pedidos à IA hoje" (`GET /v1/uso`, dia de Manaus), "Tentar novamente", adaptar aula para outra série/turma (`POST aulas/:id/duplicar`), cabeçalho de impressão (localStorage).
6. **Acabamento**: 2 capturas reais em `docs/screenshots/` (História 7º, Redação 3ª série), docs atualizados, horário de Manaus nas telas.
- **Planejamento anual** (`POST sequencias {abrangencia:'anual'}`): 4 bimestres com BNCC sem repetição, .docx, "Detalhar este bimestre" cria o bimestral; o bimestral segue igual. Menu agora diz "Planejamento".
- **Correções de uso (último commit)**: capa/.pptx com matéria real e π só em Matemática; texto da correção em lote preservado em erro; `ocupado()/executarNoBotao()` contra clique duplo; `validarEdicaoDeQuestao`; contador "só a última requisição vale"; polling com 1 aviso por queda; pilha de modais (Esc só no topo; resolver a promessa **antes** de `j.fechar()`); QR com nome seguro; `slides.html?aula=<id>`; aula interativa (desafio vazio, ponto só no 1º acerto, erros por par, chave de progresso por link, gráfico vazio). Módulos puros novos: `public/core/{arquivos,assincrono,jogos}.js` (`jogos.js` é embutido na página do aluno: só `export function`).

## Última rodada (depois do handoff original)
- Revisão de uso (`ac47fae`): login sem e-mail duplicado; aviso + estado coerente ao mudar o gabarito; acessibilidade (sem aria-live na main, "Pular para o conteúdo", landmarks).
- e2e no repositório (`npm run e2e`, `test/e2e/proff.e2e.mjs`); `npm test` fixado em `test/*.test.js`.
- Aviso "assunto não aparece na BNCC da série" (só Fundamental 2, fora do Inglês; no Médio daria 24% de alarme falso).
- Teste do .pptx de verdade (pptxgenjs 3.12.0 em devDependencies; `exportarPptx(deck, entrada, { Biblioteca, salvar })`).
- `ocupado()` nos Excluir; instrução do ENEM sem duplicar (`instrucaoQueFalta`); guia de 3 passos na biblioteca vazia.
- Proposta de correção de discursivas/redações: `docs/PROPOSTA_CORRECAO_DISCURSIVAS.md` (**aguarda aprovação; não implementar antes**).

## Rodada "erros da avaliação" (12/12, aula de História 2ª série `65f7dca2…`, nota 6,5)
Commits na branch: `27c6fb5` Apresentar próprio (sem Reveal; fundo, setas, contador, Sair) · `225e60a` revisão de fatos (`revisao-factual` + anacronismos; falso positivo do ano de publicação) · `d941494` desempenho (canal realtime único, listas sem `estado`, progresso com tempo estimado) · `162caad` celular (abas em select, menu ☰, Excluir na zona de perigo, plural, BNCC editável no "Editar plano") · `7457822` acessibilidade (rótulos de ícones, topo sem provedor/cota/versão → `chaves.html`) · landing `/conheca/` com 14 matérias.
- **Não feito e por quê**: (1) conteúdo da aula de produção `65f7dca2` (slides 4, 6, 8 e referência) não foi editado: sem acesso ao banco de produção; o dono corrige com ✏️/🔄 (correções sugeridas na resposta). (2) Geração em paralelo das etapas dos slides (4 min para 17) não feita: muda a fila; só tempo estimado/progresso. (3) Imagens nos slides: precisa de fonte com licença (ex.: Wikimedia Commons com autor/licença) ou envio pelo professor (Supabase Storage); não implementado.
- PostgREST real validado localmente (Postgres 16 + PostgREST 12.2.3) para os caminhos JSON de `CAMPOS_RESUMO_ESTADO`.

## Pendências / riscos conhecidos
- Tudo foi testado com IA **simulada** (`LLM_MOCK=1`); falta gerar aulas reais (chaves Groq/Gemini/OpenRouter) de cada matéria num preview da Vercel e revisar a qualidade.
- Validadores pegam erro de forma (datas, unidades, equações, citações), **não** provam que fato/obra/citação existe: depende do `[CONFERIR]` e do aviso "Conteúdo gerado por IA: revise antes de usar em sala." em toda aula.
- Aviso de nota zero da rubrica ENEM foi escrito de memória da Cartilha do Inep: conferir com a cartilha vigente.
- Correção automática só de múltipla escolha; discursivas e redações de alunos não.
- O .pptx é gerado de verdade nos testes (Node), mas fórmulas viram texto lá (sem MathJax); a imagem de fórmula só roda no navegador.
- Progresso "Entendi!" de alunos no meio de uma aula foi zerado pela nova chave (sem compatibilidade, de propósito).
- Não implementado do pedido original: planejamento **anual** já feito; faltam só itens de polimento (ex.: comunidade por matéria já existe; exportação PDF é "Imprimir/PDF" do navegador).

## Como trabalhar aqui (atalhos)
- e2e: `npm run e2e` (Playwright do ambiente). Rodar local: `npm run demo` (porta 3000) ou `DB_MEMORIA=1 LLM_MOCK=1 PORT=31xx node server.js &`; parar só o que você iniciou (`kill $(lsof -t -i:PORTA)`).
- Suíte completa leva ~2–3 min: rodar em background e esperar (`tail --pid=$(pgrep -f "npm test")`); testes da API: `node --test test/api.test.js`.
- Navegador: Playwright já instalado (`require('playwright')`), CDNs bloqueadas → `page.route(/cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis/, …fulfill vazio)`; localizar campos por `label.campo:has(> span:text-is("Rótulo")) :is(select,input,textarea)`. Scripts de exemplo (podem ter sumido): `/tmp/claude-0/s/834201679037/scratchpad/e2e/*.mjs`.
- Editar com scripts Python de substituição exata (assert `count==1`) funcionou bem para arquivos grandes (`aula.js`, `listas.js`, `prompts.js`).
- Mock de IA: reconhece tarefas por marcas no prompt (`[materia:id]`, `[secao:x]`, `[planejamento-anual]` via `tarefa`); ao criar tarefa/matéria nova, atualizar `mock.js`/`mock-materias.js`, senão o demo e os testes de API quebram.
- Sempre que tocar `public/core/*`: sem DOM, sem `node:*` (roda no navegador e no servidor; `vercel.json` inclui a pasta via `includeFiles`).

## Mapa rápido de arquivos
`api/r.js` (todas as rotas) · `lib/{db,tarefas,ia,validacao,resultados}.js` · `public/core/` (catalogo, bncc, prompts, prompt-base, gerador, estrutura, validadores, mock*, correcao, interativa, planejamento-docx, arquivos, assincrono, jogos) · `public/js/{ui,sessao,api}.js` e `views/{aula,listas}.js` · `public/{pptx,slides-render}.js` · `public/interativa/{montar,runtime}.js` · `test/{unidade,api}.test.js` · docs em `docs/*.md` (ARQUITETURA, FLUXO_DADOS, CASOS_DE_USO RN16–RN21 e UC15a/UC20/UC21, OPERACAO_E_DEPLOY, CONFIGURACAO).
