# Proff

Gerador de plano de aula, slides e prova com gabarito conferido, do 6º ano do Ensino Fundamental à 3ª série do Ensino Médio, com IA gratuita, BNCC oficial e exportação para PowerPoint.

🌐 **Produção:** [proff-math.vercel.app](https://proff-math.vercel.app/) · apresentação: [proff-math.vercel.app/conheca](https://proff-math.vercel.app/conheca/)

## Demonstração

🔗 **Versão online:** [proff-math.vercel.app](https://proff-math.vercel.app/)

| Geração da aula | Slides gerados |
|---|---|
| ![Formulário de nova aula: série, assunto, nível da turma e pedido do professor](docs/screenshots/geracao-de-aula.png) | ![Aba de slides de uma aula de Função afim, com os botões Apresentar e Baixar .pptx](docs/screenshots/slides.png) |

| Fundamental 2: História do 7º ano | Ensino Médio: Redação da 3ª série |
|---|---|
| ![Plano de aula de História do 7º ano sobre as Grandes navegações, com as habilidades EF07HI06 e EF07HI02 no texto oficial da BNCC](docs/screenshots/fundamental-historia-7ano-plano.png) | ![Gabarito de Redação da 3ª série: questões sobre as competências do ENEM e a proposta de redação corrigida pela rubrica oficial](docs/screenshots/medio-redacao-3serie-gabarito-enem.png) |

| Avaliação montada do banco | Cartão-resposta lido pela câmera | Discursivas com sugestão da IA |
|---|---|---|
| ![Janela para montar a avaliação do banco, com habilidades, quantidade e dificuldade](docs/screenshots/avaliacao-do-banco.png) | ![Cartão-resposta impresso pelo Proff, com número de chamada e quatro questões preenchidas](docs/screenshots/cartao-resposta.png) | ![Correção de discursivas: nota sugerida por critério, com trecho da resposta e botão Aceitar nota](docs/screenshots/correcao-discursivas.png) |

Prints capturados no modo de demonstração (`npm run demo`), que roda sem Supabase e com IA simulada (o conteúdo é de exemplo): para testar, entre com qualquer e-mail.

## Problema que resolve

Preparar uma aula completa (plano, slides, prova com gabarito e atividade para os alunos) toma horas do professor. No Proff, o professor escolhe a **etapa**, a **série**, a **matéria**, até 3 **habilidades da BNCC** (texto oficial do MEC), o **assunto** e o **nível da turma**. O sistema gera cada parte em separado, para ser revisada: o plano segue um roteiro fixo e cita habilidades da BNCC, a prova tem o gabarito conferido por um segundo modelo e pelo SymPy, e a aula interativa vira um link que os alunos abrem no celular, com os resultados chegando ao professor.

Principais funções: biblioteca de aulas com turma e bimestre · editor com "refazer slide" e "trocar questão" · exportação para PowerPoint · provas A e B · banco de questões · planejamento do bimestre com BNCC, objetivos e conteúdos, baixado em Word (.docx) · versões de reforço, avançado e inclusão (DUA) · link, QR Code, Google Classroom e WhatsApp · painel de desempenho por turma · comunidade de professores.

## Correção e avaliação

- **Discursivas e redações:** cole as respostas; a IA sugere a nota com justificativa e o professor aceita ou ajusta. Redação pela rubrica do ENEM.
- **Cartão-resposta:** imprima, aplique e fotografe. A leitura acontece no próprio aparelho, sem enviar a foto.
- **Avaliação do banco:** monte por habilidade, quantidade e dificuldade com questões que você já tem.
- **Imagens nos slides:** do Wikimedia Commons, com autor e licença, ou suas.

## Matérias

| Etapa | Matérias |
|---|---|
| Ensino Fundamental, anos finais (6º ao 9º ano) | Língua Portuguesa, Matemática, Ciências, História, Geografia, Língua Inglesa, Arte, Educação Física |
| Ensino Médio (1ª a 3ª série) | Língua Portuguesa e Literatura, Redação, Matemática, Física, Química, Biologia, História, Geografia, Filosofia, Sociologia, Língua Inglesa, Arte, Educação Física |

Cada matéria tem prompt-base, roteiro de aula, assuntos sugeridos e habilidades BNCC próprios (`public/core/catalogo.js`, `prompt-base.js`, `bncc-dados.js`). Todas as matérias têm as quatro partes (plano, slides, avaliação com gabarito conferido e aula interativa), cada uma com o seu validador (`public/core/validadores.js`); Matemática confere com SymPy. A tela marca "em breve" qualquer parte que um dia fique fora de `partes`.

Planejamento: por bimestre (sequência de aulas + documento .docx) ou do ano letivo inteiro (4 bimestres com BNCC, objetivos e conteúdos, em .docx), com "Detalhar este bimestre" levando do anual ao bimestral.

Facilitadores: correção em lote da prova com desempenho por habilidade da BNCC e sugestões de reforço (também no painel da turma), adaptar a aula para outro nível, série ou turma, cabeçalho de impressão editável, pedidos à IA restantes no dia e "Tentar novamente" quando uma geração falha.

## Stack

| Parte | Tecnologia |
|---|---|
| Front-end | HTML, CSS e JavaScript (módulos ES) sem framework nem bundler, em `public/` |
| Bibliotecas do navegador (CDN) | supabase-js 2, KaTeX 0.16.11, pptxgenjs 3.12.0, docx 9.8.1, MathJax 3.2.2, qrcode-generator 1.4.4 |
| Back-end | Funções serverless na **Vercel**: Node.js ≥ 20 (`api/r.js`) e Python 3.12 com SymPy 1.14 (`api/sympy_comparar.py`) |
| Banco e login | **Supabase** (Postgres com RLS, Auth, Realtime e Storage para as imagens enviadas) |
| IA | Groq, Gemini e OpenRouter, com troca automática de provedor e modelo |
| Testes | `node:test` e `unittest` (Python) na CI do GitHub Actions; Playwright para os testes de navegador |
| Imagens livres | API do Wikimedia Commons |
| Validação no servidor | Zod 4 (`lib/validacao.js`) |
| Pacotes | npm (`@supabase/supabase-js`, `@vercel/functions`, `zod`; `docx` e `pptxgenjs` só nos testes) e pip (`sympy`) |

## Pré-requisitos

- Node.js 20 ou mais novo (a CI usa o 22) e npm.
- Python 3.12 com pip (só para os testes da conferência simbólica).
- Para produção: conta no Supabase, conta na Vercel e ao menos uma chave de IA (Groq, Gemini ou OpenRouter). Os links para criar as chaves estão em [`public/chaves.html`](public/chaves.html).

## Instalação

```bash
git clone https://github.com/supp3rdan/Proff.git
cd Proff
npm ci
pip install -r requirements.txt
```

## Variáveis de ambiente

Copie o modelo e preencha:

```bash
cp .env.example .env
```

| Variável | Para quê |
|---|---|
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Banco e login (a `service_role` fica só no servidor) |
| `GROQ_API_KEY`, `GEMINI_API_KEY`, `OPENROUTER_API_KEY` | IA (basta uma) |
| `WORKER_SECRET` | Protege as chamadas internas da fila e do SymPy |
| `APP_URL` | Endereço de produção usado pela fila |
| `ETAPAS_PARALELAS` | Partes da aula geradas ao mesmo tempo, de 1 a 5 (padrão 3) |
| `LIMITE_DIARIO` | Pedidos à IA por professor por dia (padrão 400) |

Lista completa, exemplos seguros e variáveis de desenvolvimento: [docs/OPERACAO_E_DEPLOY.md](docs/OPERACAO_E_DEPLOY.md#2-variáveis-de-ambiente).

## Execução local

```bash
npm run demo   # sem Supabase e sem IA: banco em memória e IA simulada → http://localhost:3000
npm run dev    # com o .env preenchido (Supabase e chaves reais)
```

No modo de demonstração, o login pede só um e-mail e os dados somem quando o servidor reinicia. A conferência com SymPy só roda na Vercel; localmente a conferência fica só com a IA.

## Testes

```bash
npm test                              # tudo (o mesmo comando da CI)
node --test test/unidade.test.js      # unidade
node --test test/api.test.js          # integração da API (modo memória)
node --test test/novidades.test.js test/novidades-api.test.js   # correção, cartão, banco, imagens e fila
npm run test:sympy                    # SymPy
npm run e2e                           # navegador, no modo demonstração (exige Playwright instalado; fora da CI)
```

## Documentação

| Documento | Conteúdo |
|---|---|
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Componentes, fluxos (login, fila de geração, IA, gabarito, aula pública), decisões, erros, segurança e observabilidade |
| [docs/FLUXO_DADOS.md](docs/FLUXO_DADOS.md) | DFD níveis 0 e 1, modelo de dados (ER), estrutura de `aulas.estado` e contratos da API |
| [docs/CASOS_DE_USO.md](docs/CASOS_DE_USO.md) | Atores, diagrama de casos de uso, regras de negócio e especificação de cada caso |
| [docs/OPERACAO_E_DEPLOY.md](docs/OPERACAO_E_DEPLOY.md) | CI/CD, deploy na Vercel, variáveis de ambiente, monitoramento e solução de problemas |
| [docs/CONFIGURACAO.md](docs/CONFIGURACAO.md) | Passo a passo para configurar Supabase e Vercel do zero |
| [docs/ERROS_CORRIGIDOS.md](docs/ERROS_CORRIGIDOS.md) | Bugs já corrigidos, com causa e regra para não voltarem |
| [docs/HANDOFF_SESSAO.md](docs/HANDOFF_SESSAO.md) | Situação atual, o que falta e o que ainda precisa de teste real |
| [.claude/CLAUDE.md](.claude/CLAUDE.md) e [AGENTS.md](AGENTS.md) | Guia curto para assistentes de IA: regras e onde procurar cada assunto |

## Estrutura

```
api/r.js                 todas as rotas da API (uma função na Vercel)
api/sympy_comparar.py    comparação exata de respostas (Python + SymPy)
lib/                     servidor: dados (db.js), IA (ia.js), fila (tarefas.js), validação (validacao.js, Zod), HTTP, resultados
supabase/migrations/     banco: tabelas, RLS, funções, tempo real, matérias e BNCC completa
scripts/                 build, extração da BNCC oficial (bncc-extrair.py) e SQL da BNCC (bncc-sql.js)
public/app.js, public/js/  aplicativo do professor
public/core/             núcleo compartilhado navegador/servidor: catálogo de matérias, BNCC, prompts, IA, validação, LaTeX, provas A/B, correção, cartão-resposta, banco, imagens
public/interativa/       página da aula interativa
public/pptx*.js, slides* slides e exportação para PowerPoint
public/conheca/          página de apresentação (feita com a taste-skill, licença MIT)
server.js                servidor local que imita a Vercel
vercel.json              build, funções, reescritas e cabeçalhos
test/                    testes de unidade, integração, SymPy e navegador (e2e/)
```

## Limitações

- Conteúdo gerado por IA: revise antes de usar em sala. A conferência do gabarito reduz, mas não elimina, erros.
- As habilidades da BNCC usam o texto oficial do documento do MEC (http://basenacionalcomum.mec.gov.br/), extraído por `scripts/bncc-extrair.py`.
- As 14 matérias (Fundamental 2 e Ensino Médio) geram plano, slides, avaliação com gabarito conferido e aula interativa. Na Redação, o gabarito é a rubrica do ENEM.
- As notas de discursivas e redações são sugestões da IA: o professor decide. Os nomes não são enviados à IA, mas o texto do aluno é.
- Fórmulas, PowerPoint e QR Code dependem de bibliotecas da CDN jsDelivr; sem acesso a ela, esses recursos não carregam.

## Licença

Distribuído sob a licença MIT. Veja [`LICENSE`](LICENSE).
