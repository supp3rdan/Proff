# Casos de uso e regras de negócio

[← README](../README.md) · [Arquitetura](ARQUITETURA.md) · [Fluxo de dados](FLUXO_DADOS.md) · [Operação e deploy](OPERACAO_E_DEPLOY.md)

## 1. Atores

| Ator | Tipo | Como entra no sistema |
|---|---|---|
| Visitante | Pessoa sem login | Página de login (`public/index.html`) e apresentação (`public/conheca/`) |
| Professor | Usuário autenticado (Supabase Auth) | App em `/` com token Bearer em cada chamada |
| Aluno | Anônimo | Página pública `/a/:slug`, sem conta |
| Worker da fila | Sistema interno | `POST /api/r?rota=worker` com `x-worker-secret` (`lib/tarefas.js`) |
| APIs de IA | Sistema externo | Chamadas pelo servidor (`public/core/llm.js`) |
| Supabase Auth | Sistema externo | Login no navegador e validação do token no servidor |

Não há perfil de administrador nem job agendado no código. A única execução sem pedido de pessoa é o encadeamento da fila, que sempre começa por uma ação do professor.

## 2. Diagrama de casos de uso

```mermaid
flowchart LR
  VIS["Visitante"]
  PROF["Professor"]
  ALU["Aluno"]
  WRK["Worker da fila"]
  IA["APIs de IA"]

  subgraph Conta
    UC01(["UC01 Criar conta e entrar"])
  end

  subgraph Aulas
    UC02(["UC02 Criar aula e gerar plano"])
    UC03(["UC03 Gerar slides"])
    UC04(["UC04 Gerar avaliação com gabarito conferido"])
    UC05(["UC05 Gerar aula interativa"])
    UC06(["UC06 Editar, refazer slide ou trocar questão"])
    UC07(["UC07 Gerar provas A e B"])
    UC08(["UC08 Exportar PowerPoint ou imprimir"])
    UC09(["UC09 Duplicar em outro nível"])
    UC10(["UC10 Avaliar conteúdo com 👍 ou 👎"])
    UC24(["UC24 Colocar imagem em um slide"])
  end

  subgraph Turma["Turmas e alunos"]
    UC11(["UC11 Gerenciar turmas"])
    UC12(["UC12 Publicar aula interativa"])
    UC13(["UC13 Responder e enviar resultado"])
    UC14(["UC14 Ver resultados e painel da turma"])
    UC20(["UC20 Corrigir a prova em lote"])
    UC22(["UC22 Usar o cartão-resposta"])
    UC23(["UC23 Corrigir discursivas e redações"])
  end

  subgraph Planejamento
    UC15(["UC15 Planejar o bimestre"])
    UC16(["UC16 Usar o banco de questões"])
    UC17(["UC17 Compartilhar e usar aulas da comunidade"])
  end

  subgraph Fila
    UC18(["UC18 Processar etapa de tarefa"])
    UC19(["UC19 Retomar tarefa parada"])
  end

  VIS --> UC01
  PROF --> UC02
  PROF --> UC03
  PROF --> UC04
  PROF --> UC05
  PROF --> UC06
  PROF --> UC07
  PROF --> UC08
  PROF --> UC09
  PROF --> UC10
  PROF --> UC11
  PROF --> UC12
  PROF --> UC14
  PROF --> UC15
  PROF --> UC16
  PROF --> UC17
  PROF --> UC20
  PROF --> UC22
  PROF --> UC23
  PROF --> UC24
  UC22 -.->|"preenche"| UC20
  UC23 --> IA
  ALU --> UC13
  WRK --> UC18
  PROF --> UC19
  UC02 -.->|"inclui"| UC18
  UC03 -.->|"inclui"| UC18
  UC04 -.->|"inclui"| UC18
  UC05 -.->|"inclui"| UC18
  UC15 -.->|"inclui"| UC18
  UC18 --> IA
  UC06 --> IA
```

## 3. Regras de negócio

| Código | Regra | Onde |
|---|---|---|
| RN01 | Etapa e série: Fundamental 2 (6º a 9º ano) ou Ensino Médio (1ª a 3ª série); a matéria precisa existir na etapa; assunto obrigatório com até 150 caracteres | `lib/validacao.js` (Zod), `validarEntrada` (`public/core/gerador.js`), restrições do SQL |
| RN02 | Nível da aula: `regular`, `reforco`, `avancado` ou `inclusao` | `NIVEIS_VALIDOS`, `public/core/prompts.js`, SQL |
| RN03 | Slides e avaliação exigem plano; aula interativa exige slides | `PRE_REQUISITO` em `api/r.js` (409) |
| RN04 | Só uma tarefa ativa por tipo e aula: um segundo pedido devolve a tarefa existente | `POST /v1/aulas/:id/gerar` |
| RN05 | Gerar de novo uma parte pronta limpa só aquela parte (e as que dependem dela) e ignora o cache | `POST /v1/aulas/:id/gerar` |
| RN06 | Até `LIMITE_DIARIO` (padrão 400) pedidos à IA por professor por dia; respostas do cache não contam | `lib/ia.js` |
| RN07 | Todo gabarito é conferido por outro provedor; discursivas divergentes passam pelo SymPy e depois pela IA | `conferirProva` (`public/core/gerador.js`) |
| RN08 | Toda questão conferida ou trocada entra no banco de questões do professor | etapa `conferir`, rota `regerar-questao` |
| RN09 | Mudou a prova (edição, troca, banco, nova geração): as versões A/B antigas são apagadas | `estado.versoes = null` em `api/r.js` e `lib/tarefas.js` |
| RN10 | O plano cita habilidades da lista oficial BNCC (conferidas) e pode usar como referência um plano bem avaliado (👍) da mesma série e assunto | etapa `plano`, `conferirBncc`, `db.aulaDeReferencia` |
| RN11 | Publicar a aula interativa exige `estado.interativa.jogos`; publicar na comunidade exige plano | `POST /v1/aulas/:id/publicar` |
| RN12 | Professor só vê e altera os próprios dados; aula de outro professor responde 404 | `aulaDoProfessor` e similares, RLS |
| RN13 | Aluno não tem conta; envio com apelido de até 40 caracteres, no máximo 300 envios por aula a cada 10 minutos | `POST /v1/publica/:slug/resultado` |
| RN14 | Planejamento do bimestre: conteúdos de 3 a 2000 caracteres, de 2 a 20 aulas (padrão 8) | `POST /v1/sequencias`, SQL |
| RN15 | Planejamento detalhado: até 10 habilidades, só da lista oficial da matéria na série; competências específicas (texto oficial da área, só no Ensino Médio) saem das habilidades; competências gerais só de 1 a 10; exige objetivos e conteúdos | `validarPlanejamento` (`public/core/gerador.js`) |
| RN16 | O professor escolhe até 3 habilidades da BNCC da matéria na série; o plano começa por elas e só aceita códigos da lista oficial (texto do MEC). Nenhum código é inventado | `validarEntrada`, `conferirBncc`, `GET /v1/bncc` |
| RN17 | Cada matéria tem regras, roteiro de aula e campos próprios no prompt; a IA não inventa fontes, autores, datas, leis ou citações e marca o que é incerto com `[CONFERIR]` | `public/core/prompt-base.js`, `regras()` em `public/core/prompts.js` |
| RN18 | Fora da Matemática, slides, avaliação e aula interativa ficam "em preparação" até o validador da matéria existir (409) | `parteDisponivel` (`public/core/catalogo.js`), `POST /v1/aulas/:id/gerar` |
| RN19 | Toda aula mostra "Conteúdo gerado por IA: revise antes de usar em sala." | `public/js/views/aula.js` |
| RN20 | A correção automática só usa questões de múltipla escolha; a habilidade de cada questão só pode ser um código do próprio plano ou o código único que a questão tinha no banco (sem palpite); abaixo de 60% de acerto vira sugestão de reforço | `public/core/correcao.js`, `public/core/gerador.js` |
| RN21 | O limite diário de pedidos à IA (`LIMITE_DIARIO`) vira à meia-noite de Manaus | `lib/db.js` (`diaDeHoje`), migration `20261212000000_uso_diario_manaus.sql` |
| RN22 | Discursivas e redações: a IA só sugere. A nota entra no desempenho depois que o professor aceita, valendo até 1 acerto. Nível fora da lista fica sem nota; possível zero nunca é aplicado sozinho; o nome do aluno não é enviado à IA | `public/core/discursivas.js`, `sugerirCorrecao` (`public/core/gerador.js`) |
| RN23 | Imagem no slide: do Wikimedia Commons só com licença livre e autor informado; a enviada exige crédito. O crédito acompanha a imagem na tela e no .pptx | `public/core/imagens.js`, `PATCH /v1/aulas/:id` |
| RN24 | Aula copiada (comunidade ou duplicada) começa sem correção: dados de alunos não são copiados | `api/r.js` |
| RN25 | Só escolhas reversíveis (curtir, 👍/👎, turma e bimestre da aula) aparecem antes da resposta do servidor; se falhar, a tela volta e avisa. Publicar, excluir e notas esperam a confirmação | `criarOtimista` (`public/core/assincrono.js`) |
| RN26 | Campos aceitam qualquer formato (e-mail, código BNCC, data, números) e mostram o erro junto do campo; o servidor confere de novo | `public/core/campos.js`, `conferirNaHora` (`ui.js`), `lib/validacao.js` |
| RN27 | Nova aula e planejamento abrem na última série e matéria usadas (por professor, só neste navegador); o planejamento, no bimestre do mês. As opções secundárias ficam em "Mais opções", com o que está valendo no resumo | `public/core/preferencias.js`, `maisOpcoes` (`ui.js`) |

## 4. Especificação dos casos de uso

### UC01 Criar conta e entrar
- **Ator:** Visitante.
- **Pré-condições:** Supabase configurado (`GET /v1/status` devolve `autenticacao: "supabase"`).
- **Fluxo principal:** 1. Informa e-mail e senha (mínimo 6). 2. Clica em **Criar conta** (`signUp`). 3. Com confirmação de e-mail desligada, entra direto; com ela ligada, confirma pelo link e depois clica em **Entrar** (`signInWithPassword`).
- **Alternativos/exceções:** link por e-mail (`signInWithOtp`); **Esqueci / criar senha** (`resetPasswordForEmail`, depois janela de nova senha no evento `PASSWORD_RECOVERY`); e-mail já cadastrado → aviso, detectado por `identities` vazio; erros do Supabase traduzidos (`traduzirErro`); modo de demonstração → só e-mail (`POST /v1/login-demo`).
- **Pós-condições:** sessão salva no navegador; gatilho `criar_perfil` cria a linha em `perfis`.

### UC02 Criar aula e gerar plano
- **Ator:** Professor.
- **Pré-condições:** logado; ao menos um provedor de IA configurado (ou `LLM_MOCK=1`).
- **Fluxo principal:** 1. Em **Nova aula** (`#/nova`), escolhe turma (opcional, preenche o resto), etapa, série, matéria, até 3 habilidades da BNCC (lista oficial filtrável, `GET /v1/bncc`), assunto (sugestões por matéria e série), nível e, se quiser, bimestre e observações. 2. `POST /v1/aulas` valida (RN01, RN02, RN16) e cria a aula. 3. Cria a tarefa `plano` (etapas `visao` e `plano`). 4. A tela da aula mostra o progresso. 5. O plano aparece pronto para revisar.
- **Alternativos/exceções:** entrada inválida → 400; turma ou sequência de outro professor → 404; limite diário → etapa com erro (RN06); todos os provedores falham → etapa com erro e tarefa `erro`, com opção de tentar de novo.
- **Pós-condições:** `aulas` com `estado.visao`, `estado.plano` e `titulo`; tarefa `pronta`.

### UC03 Gerar slides
- **Ator:** Professor.
- **Pré-condições:** plano pronto (RN03).
- **Fluxo principal:** 1. Clica em gerar slides. 2. `POST /v1/aulas/:id/gerar` com `tipo: "slides"`. 3. Para cada seção de `public/core/estrutura.js`: material, depois slides. 4. `montar-slides` junta a apresentação. 5. Pré-visualização em miniaturas.
- **Alternativos/exceções:** sem plano → 409; falha no material de uma seção → os slides daquela seção e a montagem ficam com erro (`dependeDeFalha`); geração repetida → RN05.
- **Pós-condições:** `estado.materiais`, `estado.secoes`, `estado.slides`.

### UC24 Colocar imagem em um slide
- **Ator:** Professor.
- **Fluxo principal:** toca em 🖼️ num slide de conteúdo e busca no Wikimedia Commons ou envia uma imagem do aparelho (reduzida antes, `POST /v1/aulas/:id/imagem`) com o crédito.
- **Alternativos/exceções:** arquivo que não é JPEG, PNG ou WebP → 400; se a imagem não baixar na exportação, o .pptx sai sem ela e a tela avisa.
- **Limite conhecido:** excluir a aula não apaga a imagem enviada (cópias da comunidade podem usá-la).

### UC04 Gerar avaliação com gabarito conferido
- **Ator:** Professor.
- **Pré-condições:** plano pronto.
- **Fluxo principal:** 1. Pede a avaliação. 2. Etapas `questoes:multipla` e `questoes:discursiva`. 3. Etapa `conferir`: outro provedor resolve tudo; múltipla escolha compara a letra; discursivas que não batem vão ao SymPy e depois à IA (RN07). 4. Questões salvas no banco (RN08). 5. A tela marca as questões a revisar.
- **Alternativos/exceções:** SymPy indisponível (local ou erro) → só IA, método `ia`; conferência não concluída → etapa `conferir` com erro, mas a prova fica salva para revisão.
- **Pós-condições:** `estado.prova`, `estado.verificacao`, `estado.versoes = null`; linhas novas em `questoes`.

### UC05 Gerar aula interativa
- **Ator:** Professor.
- **Pré-condições:** slides prontos (RN03).
- **Fluxo principal:** 1. Pede a aula interativa. 2. Etapas `artigo:<seção>`, `visualizacoes` e `jogos`. 3. A tela mostra a prévia, montada no navegador com `montarPaginaInterativa`.
- **Alternativos/exceções:** `visualizacoes` falha → é opcional, e a página sai sem gráficos; falha em `jogos` → tarefa com erro, e a aula não pode ser publicada.
- **Pós-condições:** `estado.interativa` com `secoes`, `visualizacoes` e `jogos`.

### UC06 Editar, refazer slide ou trocar questão
- **Ator:** Professor.
- **Pré-condições:** a parte correspondente existe.
- **Fluxo principal:** 1a. Edita plano, slides ou prova e salva (`PATCH /v1/aulas/:id`, até 400 KB por parte). 1b. Ou pede para refazer um slide (`POST /v1/aulas/:id/regerar-slide`, com pedido opcional de até 500 caracteres). 1c. Ou troca uma questão (`POST /v1/aulas/:id/regerar-questao`).
- **Alternativos/exceções:** índice ou número inexistente → 404; conteúdo inválido ou grande demais → 400; IA indisponível → 503; limite diário → 429.
- **Pós-condições:** `estado` atualizado; questão trocada marcada como `nova` e enviada ao banco; versões A/B apagadas quando a prova muda (RN09).

### UC07 Gerar provas A e B
- **Ator:** Professor.
- **Pré-condições:** avaliação pronta.
- **Fluxo principal:** `POST /v1/aulas/:id/versoes` embaralha questões e alternativas com semente (`criarVersoes` em `public/core/versoes.js`) e devolve as duas versões e seus gabaritos.
- **Alternativos/exceções:** sem avaliação → 409.
- **Pós-condições:** `estado.versoes` preenchido.

### UC08 Exportar PowerPoint ou imprimir
- **Ator:** Professor.
- **Pré-condições:** a parte existe.
- **Fluxo principal:** slides → `.pptx` montado no navegador (`public/pptx.js`, pptxgenjs da CDN), com fórmulas em imagem ou texto Unicode (`public/pptx-matematica.js`); plano, prova e gabarito → impressão do navegador, filtrada por `body[data-imprimir]` (dá para salvar em PDF); apresentação em tela cheia → `public/slides.html` (Reveal.js); fórmulas em destaque no .pptx viram imagem com MathJax, carregado só na exportação.
- **Alternativos/exceções:** CDN indisponível → a exportação não carrega.
- **Pós-condições:** nenhuma no servidor.

### UC09 Duplicar ou adaptar (nível, série, turma)
- **Ator:** Professor.
- **Fluxo principal:** `POST /v1/aulas/:id/duplicar` com `nivel`, `serie` e `turma_id` (opcionais). Mesmo nível e mesma série → cópia com o mesmo `estado` e título "(cópia)". Outro nível ou outra série → aula nova vazia com `origem_id` e tarefa `plano` iniciada; habilidades BNCC que não existem na nova série saem.
- **Alternativos/exceções:** nível inválido, série inexistente ou matéria fora da etapa da série → 400; turma de outro professor → 404.
- **Pós-condições:** nova linha em `aulas` ligada pela `origem_id`.

### UC10 Avaliar conteúdo com 👍 ou 👎
- **Ator:** Professor.
- **Fluxo principal:** `POST /v1/aulas/:id/avaliar` com `parte`, `nota` (1 ou -1) e comentário opcional.
- **Pós-condições:** linha em `avaliacoes_conteudo`; planos com 👍 podem servir de referência para outros planos (RN10).

### UC11 Gerenciar turmas
- **Ator:** Professor.
- **Fluxo principal:** listar (`GET /v1/turmas`, com o total de aulas), criar (`POST /v1/turmas`, nome obrigatório até 80, série do 6º ano à 3ª série, matérias da turma, ano letivo) e excluir (`DELETE /v1/turmas/:id`).
- **Alternativos/exceções:** sem nome → 400.
- **Pós-condições:** ao excluir a turma, as aulas ficam sem turma (`on delete set null`).

### UC12 Publicar aula interativa
- **Ator:** Professor.
- **Pré-condições:** aula interativa gerada (RN11).
- **Fluxo principal:** 1. `POST /v1/aulas/:id/publicar` com `publica: true`. 2. O servidor cria o `slug`. 3. A tela mostra o link `/a/<slug>`, o QR Code (desenhado no navegador com qrcode-generator) e os botões **Postar no Google Classroom** e **Enviar no WhatsApp** (links de compartilhamento).
- **Alternativos/exceções:** sem jogos → 409; despublicar com `publica: false` → o link passa a mostrar "aula não disponível".
- **Pós-condições:** `aulas.publica = true`, `slug` preenchido.

### UC13 Responder e enviar resultado
- **Ator:** Aluno.
- **Pré-condições:** link válido de aula publicada.
- **Fluxo principal:** 1. Abre `/a/<slug>` (`GET publica/:slug`). 2. Lê as partes, mexe nos gráficos e responde aos jogos. 3. Informa o apelido e envia (`POST /v1/publica/:slug/resultado`).
- **Alternativos/exceções:** aula inexistente ou sem jogos → página 404 em HTML; dados inválidos → 400; excesso de envios → 429 (RN13); o navegador lembra que já enviou e não reenvia.
- **Pós-condições:** linha em `resultados` com `detalhes.erros`.

### UC14 Ver resultados e painel da turma
- **Ator:** Professor.
- **Fluxo principal:** por aula, `GET /v1/aulas/:id/resultados`; por turma, `GET /v1/turmas/:id/painel`. `resumirResultados` (`lib/resultados.js`) calcula envios, média e itens mais errados.
- **Pós-condições:** nenhuma.

### UC15 Planejar o bimestre
- **Ator:** Professor.
- **Fluxo principal:** 1. Informa turma, série, matéria, bimestre, quantidade e conteúdos (`POST /v1/sequencias`). 2. Tarefa `sequencia` gera a lista de aulas e depois o planejamento detalhado (ementa, habilidades BNCC da lista oficial, objetivos, conteúdos com tópicos, competências gerais e específicas, avaliação e recuperação). 3. A tela mostra o planejamento em blocos. 4. **Baixar .docx** abre a janela de cabeçalho (professor, escola, turma, salvos com `PATCH /v1/sequencias/:id`) e baixa o documento no formato de tabela: ficha de identificação e tabela do bimestre HABILIDADES | OBJETIVOS | CONTEÚDOS, mais a sequência de aulas. 5. Em cada item, **Gerar esta aula** abre a nova aula já preenchida; ao salvar, `POST /v1/aulas` com `sequencia_id` e `ordem` grava o `aula_id` no item.
- **Alternativos/exceções:** conteúdos com menos de 3 caracteres → 400 (RN14); falha no planejamento detalhado → a lista de aulas fica pronta e aparece o botão **Gerar planejamento detalhado** (`POST /v1/sequencias/:id/detalhar`); **Refazer o planejamento detalhado** gera de novo sem cache; banco sem a coluna `detalhes` → aviso para rodar a migration; CDN da `docx` indisponível → erro na janela de download.
- **Pós-condições:** `sequencias.itens` e `sequencias.detalhes` preenchidos; itens ligados às aulas criadas; arquivo .docx editável no computador do professor.

### UC15a Planejar o ano letivo
- **Ator:** Professor.
- **Fluxo principal:** em Planejamento, escolhe "Ano letivo", série, matéria e os conteúdos do ano. `POST /v1/sequencias` com `abrangencia: 'anual'` cria a sequência e a tarefa de uma etapa (`planejamento-anual`). O resultado traz os 4 bimestres (habilidades só da lista oficial da série, sem repetir entre bimestres; objetivos; conteúdos), ementa, competências, avaliação e a cobertura da BNCC da série. "Baixar .docx" gera uma tabela por bimestre. "Detalhar este bimestre" (`POST /v1/sequencias/:id/bimestre`) cria a sequência bimestral daquele bimestre, que segue o UC15.
- **Alternativos/exceções:** abrangência inválida → 400; bimestre fora de 1 a 4 → 400; anual ainda sem planejamento ou sequência bimestral → 409; banco sem a coluna `detalhes` → 503 com a migration a rodar. Pedir de novo um bimestre já detalhado abre o existente.
- **Pós-condições:** o bimestral continua igual (sequência de aulas + planejamento detalhado + .docx), agora com link para o anual de origem.

### UC16 Usar o banco de questões
- **Ator:** Professor.
- **Fluxo principal:** listar com filtros de série, matéria, tipo, dificuldade, habilidade BNCC e busca (`GET /v1/questoes`), excluir (`DELETE /v1/questoes/:id`) ou adicionar à prova de uma aula (`POST /v1/aulas/:id/questoes-do-banco`, até 30).
- **Montar do banco:** na aba Avaliação, o professor marca habilidades, quantidade e dificuldade, vê a prévia, troca ou tira questões e substitui a avaliação (ou acrescenta). O sorteio equilibra as habilidades, ignora repetidas e avisa o que faltou. Não usa IA.
- **Alternativos/exceções:** nenhuma questão válida → 400.
- **Pós-condições:** questões copiadas para `estado.prova` com `verificacao.do_banco`; versões A/B apagadas.

### UC17 Compartilhar e usar aulas da comunidade
- **Ator:** Professor.
- **Fluxo principal:** 1. Marca a aula para a comunidade (`POST /v1/aulas/:id/publicar` com `comunidade: true`). 2. Outros professores listam (`GET /v1/comunidade`, por curtidas), curtem (`POST /v1/comunidade/:id/curtir`, alterna) e copiam (`POST /v1/comunidade/:id/usar`).
- **Alternativos/exceções:** aula sem plano → 409; aula fora da comunidade → 404.
- **Pós-condições:** cópia com `origem_id` na conta de quem usou; curtidas em `curtidas`.

### UC18 Processar etapa de tarefa
- **Ator:** Worker da fila.
- **Pré-condições:** tarefa `pendente` ou `rodando` com etapa `aguardando`.
- **Fluxo principal:** 1. Pega a trava (`travar_tarefa`, 240 s). 2. Executa o próximo lote: uma etapa, ou até `ETAPAS_PARALELAS` etapas independentes ao mesmo tempo (`proximoLote` e `executar` em `lib/tarefas.js`). 3. Salva o resultado em `aulas.estado` ou `sequencias` e a etapa como `pronto`. 4. Chama o worker de novo para a etapa seguinte.
- **Alternativos/exceções:** trava ocupada → não faz nada; aula excluída → tarefa `erro`; etapa falha → `erro` na etapa e segue para as outras; segredo errado → 401.
- **Pós-condições:** sem etapas restantes → tarefa `pronta`, ou `erro` com a lista do que falhou.

### UC19 Retomar tarefa parada
- **Ator:** Professor (indireto, ao abrir a aula ou consultar a tarefa).
- **Pré-condições:** tarefa ativa, sem trava válida e sem atualização há mais de 20 s.
- **Fluxo principal:** `GET /v1/aulas/:id`, `GET /v1/tarefas/:id`, `POST /v1/tarefas/:id/continuar` ou `GET /v1/sequencias/:id` chamam `retomarSeParada`, que roda a próxima etapa ali mesmo.
- **Pós-condições:** a fila volta a andar.

### UC20 Corrigir a prova em lote e ver o desempenho por habilidade
- **Ator:** Professor.
- **Fluxo principal:** na aba "Correção e habilidades", cola uma linha por aluno ("Ana: A C B D", "12 (B): ACBD"). `POST /v1/aulas/:id/correcao` (Zod) lê, corrige pelas versões A/B e salva em `estado.correcao`. A tela mostra média, acerto por habilidade da BNCC (cada questão traz a habilidade do plano que avalia), por questão e por aluno, e sugestões de reforço (habilidade ou questão abaixo de 60%, grupo de reforço, botão "Criar versão de reforço").
- **Alternativos/exceções:** sem questões de múltipla escolha → 409; nenhuma linha válida → 400; linhas ruins voltam em `erros` e as boas são corrigidas. Nova prova, nova versão B ou edição da prova apagam a correção.
- **Pós-condições:** o painel da turma (`GET /v1/turmas/:id/painel`) soma as correções por habilidade.

### UC22 Usar o cartão-resposta
- **Ator:** Professor.
- **Fluxo principal:** 1. Imprime os cartões (2 por A4, até 30 questões, versão já marcada). 2. Fotografa os cartões preenchidos. 3. O navegador lê as marcas e escreve as linhas na caixa da correção em lote. 4. O professor confere e toca em "Corrigir".
- **Alternativos/exceções:** marca dupla ou fraca fica em branco (`-`) ou é avisada; cartão de outra avaliação é ignorado; foto sem os quatro cantos pede outra.
- **Pós-condições:** nenhuma foto é enviada nem guardada.

### UC23 Corrigir discursivas e redações com sugestão da IA
- **Ator:** Professor.
- **Fluxo principal:** 1. Escolhe a questão e cola as respostas (`Nome: resposta` ou `# Nome` + texto). 2. Vê quantos pedidos à IA serão usados e confirma. 3. Revisa cada sugestão (critérios, justificativa, trecho e alertas). 4. Aceita, ajusta ou aceita em lote as que não têm alerta.
- **Alternativos/exceções:** geração em andamento → 409; limite diário no meio → o que falta continua na caixa; questão alterada durante a correção → 409.
- **Pós-condições:** notas aceitas entram na média, nas habilidades e no painel da turma. "Apagar respostas" remove textos e notas.

### UC21 Ver os pedidos à IA que restam hoje e tentar de novo
- **Ator:** Professor.
- **Fluxo principal:** o selo do topo chama `GET /v1/uso` (dia de Manaus) a cada tela e ao fim de cada geração. Se uma tarefa falha, o botão "Tentar novamente" gera só as partes que faltaram (o cliente de IA já tenta o próximo provedor antes de falhar).

### Outros
- Cabeçalho de impressão (escola, professor, turma, data): botão "Cabeçalho" no plano, na avaliação e no gabarito; fica no `localStorage` do navegador.
- Excluir aula: `DELETE /v1/aulas/:id` (tarefas, resultados, curtidas e avaliações saem em cascata; questões ficam com `aula_id` nulo).
- Excluir sequência: `DELETE /v1/sequencias/:id`.
