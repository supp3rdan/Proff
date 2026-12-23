# Proposta: correção de discursivas e redações com sugestão da IA

**Status: implementado para texto colado (discursivas e redação). Falta a foto da resposta (fase 3).**

Diferenças em relação ao desenho: a correção não usa a fila (o navegador envia lotes de 10 respostas, ou uma redação por vez, sem mudança no banco) e não há sublimite próprio: a tela mostra quantos pedidos vai usar antes de começar.

## Princípios
- A IA **sugere**; a nota é do professor. Cada sugestão aparece como "Sugestão da IA", com justificativa e trecho da resposta. Só entra no painel depois de "Aceitar" ou "Ajustar".
- Nenhuma foto é guardada. Guardamos só o texto (transcrito ou colado), o nome ou nº de chamada, a sugestão e a nota final. A foto vai só para o provedor de IA, no momento da transcrição.
- O código confere a resposta da IA: os níveis permitidos, a soma e as notas dentro da faixa. Valor inválido vira "revisar".

## Fluxo do professor (aba "Correção e habilidades" → nova seção "Discursivas e redação")
1. Escolhe a questão discursiva ou a proposta de redação.
2. Envia as respostas de um destes jeitos:
   - **Colar texto:** blocos `Nome: resposta`, separados por linha em branco. Serve para o professor que digita ou usa um formulário online.
   - **Fotografar** (fase 3): um aluno por foto, pelo `<input type="file" accept="image/*" capture="environment">`. A imagem é reduzida no navegador para menos de 700 KB, porque o corpo da requisição tem limite de 800 KB. Volta uma **transcrição para o professor conferir e corrigir** antes de pedir a nota, já que a leitura de letra de mão erra.
3. Clica em "Sugerir notas". Vira uma tarefa na fila, com progresso, igual às outras gerações.
4. Revisa cartão por cartão: nota sugerida, critérios e justificativas, com os botões **Aceitar** e **Ajustar** e o atalho "Aceitar todas".
5. As notas finais entram na correção em lote: média, painel por habilidade (a questão já tem `habilidade`) e grupo de reforço.

## Como a IA dá a nota
- **Discursiva:** critérios tirados do gabarito (`resposta` + `resolucao`): ideia central, justificativa e, quando houver, conta ou unidade. Notas possíveis: 0, ½ ou 1 ponto, com uma frase por critério. Ciências, Física e Química passam também pela comparação de grandezas por código (`compararGrandezas`) quando a resposta tem número e unidade.
- **Redação:** a rubrica do ENEM já está no código (`RUBRICA_ENEM`, `NOTAS_ENEM`).
  - **Notas:** a IA devolve, para cada competência, um nível entre 0, 40, 80, 120, 160 e 200, com justificativa e trecho. O código soma o total, de 0 a 1000, e recusa qualquer valor fora da lista.
  - **Nota zero:** se a IA apontar fuga ao tema, texto que não é dissertativo-argumentativo ou até 7 linhas, o código nunca zera sozinho. A redação vai para "revisar" e o professor confirma.
  - **Segunda opinião** (opcional, desligada por padrão): outro modelo dá a nota. Se alguma competência divergir em 80 pontos ou mais, a redação vai para "revisar". Isso dobra o custo.

## API (rotas novas em `api/r.js`, entradas validadas com Zod)
- `POST aulas/:id/correcao/discursivas`, com `{ numero, respostas: [{ nome, texto }] }`. Cria uma tarefa `correcao-discursiva`. Cada pedido à IA leva até 10 respostas **da mesma questão** (discursivas) ou **1 redação**.
- `POST aulas/:id/correcao/transcrever`, com `{ imagem }` (JPEG em base64, até 700 KB). Devolve `{ texto }` para o professor conferir. Usa um modelo com visão, como o Gemini Flash. Sem chave de visão configurada, a resposta é 409 com a mensagem "Fotos indisponíveis: cole o texto".
- `PATCH aulas/:id/correcao/discursivas`, com `{ numero, notas: [{ nome, nota_final }] }`. Grava as notas aceitas ou ajustadas.
- Os dados ficam em `estado.correcao.discursivas[numero] = [{ nome, texto, sugestao: { nota, criterios: [{ nome, nivel, justificativa, trecho }] }, nota_final, revisada }]`. Mudar o gabarito apaga tudo, como já acontece com a correção em lote (`perdasAoMudarGabarito`).

## Custo e limites (estimativas a confirmar com medição real)
- **Redação:** de 30 linhas, cerca de 400 palavras, uns 600 tokens. Com a rubrica (cerca de 1.200) e a resposta (cerca de 400), dá **por volta de 2,2 mil tokens por redação**. Uma turma de 40 dá uns 90 mil tokens e **40 pedidos**, ou 80 com segunda opinião ou com foto.
- **Discursivas:** 10 respostas curtas por pedido, uns 2 mil tokens. Uma turma de 40 dá **4 pedidos por questão**.
- **Conta no `LIMITE_DIARIO`** (400 por professor). Proposta: um sublimite `LIMITE_CORRECOES_DIARIO` (padrão 120) para a correção não consumir a cota de geração de aulas, mostrado no selo do topo ("x correções restantes hoje").
- **Usa o cache por sha256 que já existe:** a mesma resposta corrigida de novo não gasta pedido.

## Privacidade (LGPD: são dados de estudantes)
- Pedir só o primeiro nome ou o nº de chamada, como já é feito hoje. Avisar na tela que a resposta vai para um provedor de IA.
- Não guardar imagem. Ter um botão "Apagar respostas desta avaliação".
- Não mandar o nome do aluno para a IA: o servidor troca por um identificador e desfaz a troca na volta.

## Fases sugeridas
1. **Discursivas por texto colado**, com rubrica tirada do gabarito e revisão (sem foto).
2. **Redação por texto colado**, com rubrica do ENEM, zero que precisa de confirmação e segunda opinião opcional.
3. **Foto com transcrição** para o professor conferir, se houver chave de visão.

## Perguntas para o dono antes de codar
1. Pode usar o Gemini (visão) para a foto, ou fica só texto colado?
2. Aceita o sublimite `LIMITE_CORRECOES_DIARIO` (padrão 120)?
3. Guardar o texto das respostas na aula, ou só as notas, descartando o texto depois de revisado?
4. A segunda opinião na redação já vem ligada ou desligada?
