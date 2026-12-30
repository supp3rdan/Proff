# Situação do projeto (para continuar em outra sessão)

Atualizado em 30/12/2026. Regras e mapa: [`.claude/CLAUDE.md`](../.claude/CLAUDE.md) (não repetidos aqui). O histórico está no `git log`.

## Pronto e em produção
- 14 matérias com plano, slides, avaliação com gabarito conferido e aula interativa; 883 habilidades oficiais da BNCC.
- Planejamento bimestral e anual em .docx, turmas, painel, comunidade, provas A e B.
- 23/12: discursivas e redações com sugestão da IA (texto colado), cartão-resposta lido pela câmera, avaliação montada do banco, imagens nos slides e etapas em paralelo. Não precisou de migração.
- Migrações rodadas pelo dono no Supabase: até `20261212000000_uso_diario_manaus.sql` (a última).

## Na branch, ainda fora da `main`
- 30/12: percepção de velocidade (esqueletos, progresso com prazo, validação na hora, interface otimista, "Mais opções", últimas escolhas). Sem migração.

## Testado só em simulação (confirmar no uso real)
- Qualidade das notas sugeridas e do conteúdo: os testes usam IA simulada.
- Leitura do cartão: fotos geradas por computador, não papel com caneta e câmera de celular.
- Busca no Wikimedia Commons e envio de imagem ao Supabase Storage (o balde `imagens-aulas` é criado no primeiro envio).
- Três etapas ao mesmo tempo com os limites por minuto dos provedores grátis: se der erro 429, usar `ETAPAS_PARALELAS=1`.

## Pendências
- Ler por foto as respostas escritas à mão ([proposta](PROPOSTA_CORRECAO_DISCURSIVAS.md), fase 3).
- Excluir a aula não apaga as imagens enviadas (cópias da comunidade podem usá-las).
- O aviso de nota zero da redação foi escrito sem consultar a Cartilha do Participante do Inep: conferir com a vigente.
- Validadores pegam erro de forma (data, unidade, equação, citação), não provam que um fato ou obra existe.
- Fórmula como imagem no .pptx depende do MathJax e só é gerada no navegador; os testes em Node cobrem o texto.
