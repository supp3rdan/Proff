# Atualização do Proff • 13/12/2026

Base da revisão em main — `a7c451697d4b66064db72d14c3fbc4551d3a4d1d`. As verificações usaram dados fictícios. Nenhuma migração foi aplicada a um banco remoto.

## Instalação e reversão

1. Validar primeiro em homologação com Supabase e credenciais exclusivas. Registrar políticas, permissões e configuração das funções antes da mudança. Confirmar backup restaurável. Drenar os workers antigos e evitar novos pedidos até concluir a troca.
2. Conferir tarefas pendentes ou rodando agrupadas por aula ou sequência e tipo. Duplicatas impedem criar os índices únicos. Resolver com o responsável sem apagar histórico.
3. Aplicar em ordem as migrações pendentes de `supabase/migrations`. As cinco novas, prefixadas com `20261213`, tratam de privacidade, revisão, resultados, fila e métricas. Atualizar o esquema do PostgREST, configurar CRON_SECRET na Vercel e publicar a API e o navegador juntos. O cron tenta recuperar até cinco tarefas por dia às 08h UTC. Confirmar a execução no ambiente de destino.
4. Repetir com duas contas de teste a edição em duas abas, a publicação, o uso da comunidade, a correção em lote, a retomada de tarefa e o envio de um jogo. Páginas antigas precisam ser reabertas. Só promover após autorização de produção.
5. Em falha, suspender geração e compartilhamento. Manter as restrições de leitura e execução. Reverter o aplicativo para uma versão compatível com a projeção privada e com o cálculo no servidor. Não restaurar o fluxo antigo de cópia privada. As colunas extras podem permanecer. Para desfazer o esquema integralmente em ambiente isolado, restaurar o backup anterior e reconciliar escritas posteriores antes de reabrir. Não reexecutar a migração inicial isolada.

## Contratos e evidências

| Área | Base observada | Comportamento e validação |
|---|---|---|
| Comunidade | SQL inicial 328–334 e api/r.js 291–306, 593–599 | O teste de duas contas reproduziu a leitura de outra linha e a cópia de correções antes do ajuste. A API projeta campos pedagógicos e referências aprovadas ficam na conta do autor. Observações privadas não devem ser incluídas no texto da aula compartilhada. |
| Banco | SQL inicial 185–213 | test/banco usa PostgreSQL descartável, papéis locais e auth.uid simulado. Verifica privilégios, acesso do dono, revisão, limite e posse. Não representa os grants instalados em produção. |
| Edição | lib/tarefas.js 116–118 e api/r.js 227–250 | O teste de gravação independente falhava na base. O servidor compara revisões e reaplica componentes independentes. Clientes antigos sem revisão ainda têm proteção entre leitura e escrita do servidor, mas não detectam uma aba antiga. |
| Atividades | api/r.js 167–176 | Uso formativo. A versão é o hash dos jogos. O servidor pontua a primeira resposta e guarda apelido, placar, erros, versão e UUID da tentativa. O navegador recebe o gabarito. Não há autenticação do aluno. Resultados antigos sem versão continuam visíveis. |
| Fila | lib/tarefas.js 236–281 | O vencimento identifica a posse por 330 s, acima dos 300 s da função. A conclusão verifica a posse e grava os efeitos em uma transação. Sem renovação periódica. Interrupções podem repetir chamadas externas já cobradas. |
| IA | lib/ia.js | Até oito tentativas por cliente de etapa, prazo de 220 s para chamadas. A quota diária conta pedidos sem acerto de cache. Eventos registram tentativas e tokens quando informados. Cache de planos e formatação por conta com leitura por 24 h. Expiração não remove linhas antigas. |
| Interface | lib/http.js, public/js/views | Corpo até 800.000 bytes, 400.000 por componente. CSP em modo de relatório. Paginação por atualização e identificador, 30 itens por tela. Curtidas ordenam cada página da comunidade. A origem da conferência aparece por questão. |

## Validação e acompanhamento

Executar npm ci, npm test, npm run e2e com Chromium e npm audit. O build altera public e deve usar uma cópia descartável. O job banco usa apenas PostgreSQL descartável. Não executar os scripts de test/banco em Supabase real.

Em homologação, medir p50 e p95 de duração, tamanho das respostas, consultas por página e planos de execução. Acompanhar idade da fila, tarefas expiradas, erros, tentativas e tokens por provedor sem registrar texto de alunos. Validar com o responsável os prazos de retenção, descarte, restauração e requisitos da LGPD. Revisar cópias antigas e cache legado antes de qualquer remoção. As migrações não apagam dados existentes.

O modo demo cobre as 14 disciplinas com exemplos simulados. Ainda são necessárias revisão docente independente por série, checagem manual com leitores de tela, testes de login real, validação de conteúdo externo e avaliação da CSP antes de bloqueio. Não há certificação de segurança ou de precisão pedagógica.
