// Regras puras para chamadas assíncronas das telas (sem DOM, sem node:*).

/**
 * Contador de requisições: só a mais recente vale. Uso:
 *   const id = contador.proxima(); const r = await buscar(); if (!contador.vigente(id)) return;
 */
export function criarContadorDeRequisicoes() {
  let atual = 0;
  return {
    proxima: () => ++atual,
    vigente: (id) => id === atual,
  };
}

/**
 * Interface otimista para escolhas reversíveis (curtir, avaliar, trocar a turma): mostra na hora e confirma depois.
 * `enviar(valor)` devolve o valor que ficou no servidor. Mudou de novo durante o envio? Só a última escolha é enviada
 * em seguida (um pedido por vez). Se falhar, volta ao último valor confirmado e chama `aoFalhar(erro, tentarDeNovo)`.
 */
export function criarOtimista({ inicial, enviar, mostrar, aoConfirmar = () => {}, aoFalhar = () => {} }) {
  let confirmado = inicial;
  let desejado = inicial;
  let enviando = false;
  async function sincronizar() {
    if (enviando) return;
    enviando = true;
    try {
      // no máximo 3 voltas: rota de alternar (curtir) pode responder o contrário se o estado mudou em outra aba
      for (let i = 0; desejado !== confirmado && i < 3; i++) confirmado = await enviar(desejado);
      if (desejado !== confirmado) mostrar(desejado = confirmado);
      aoConfirmar(confirmado);
    } catch (erro) {
      const tentado = desejado;
      desejado = confirmado;
      mostrar(confirmado);
      aoFalhar(erro, () => definir(tentado));
    } finally {
      enviando = false;
    }
  }
  function definir(valor) {
    desejado = valor;
    mostrar(valor);
    return sincronizar();
  }
  return { definir, atual: () => desejado };
}

/**
 * Controle dos erros do acompanhamento de uma tarefa (polling). Regras:
 *  - 401 (sessão acabou) e 404 (tarefa não existe mais): não adianta insistir, `parar`;
 *  - outros erros (rede, 5xx): tenta de novo no próximo ciclo, mas só avisa UMA vez até voltar a responder;
 *  - quando volta a responder, `voltou` é verdadeiro uma vez (para avisar que a conexão voltou).
 */
export function criarControleDeErros() {
  let avisado = false;
  return {
    falha(erro) {
      const status = Number(erro?.status) || 0;
      const parar = status === 401 || status === 404;
      const avisar = parar || !avisado;
      avisado = true;
      return { avisar, parar };
    },
    sucesso() {
      const voltou = avisado;
      avisado = false;
      return { voltou };
    },
  };
}

/**
 * Quanto falta: média das partes já concluídas x partes que faltam, MENOS o tempo passado desde a última conclusão
 * (assim a contagem só diminui enquanto uma parte demora). Sem nenhuma concluída, usa `segPorParte`.
 * Se a previsão estourar, o texto muda em vez de congelar no zero. Devolve { restanteSeg, estourou, texto }.
 */
export function estimarEspera({ feitas = 0, total = 1, ateUltima = 0, desdeUltima = 0, segPorParte = 25 }) {
  if (!total || feitas >= total) return { restanteSeg: 0, estourou: false, texto: '' };
  const media = feitas ? Math.max(3, ateUltima / feitas) : segPorParte;
  const restanteSeg = Math.max(0, Math.round(media * (total - feitas) - desdeUltima));
  if (!restanteSeg) return { restanteSeg, estourou: true, texto: 'está demorando mais que o normal, mas continua' };
  // \u00a0: o número não se separa da unidade no fim da linha
  const texto = restanteSeg < 60 ? `faltam cerca de ${Math.ceil(restanteSeg / 5) * 5}\u00a0s` : `faltam cerca de ${Math.round(restanteSeg / 60)}\u00a0min`;
  return { restanteSeg, estourou: false, texto };
}

/**
 * Progresso e tempo estimado de uma tarefa: { feitas, total, fracao, restanteSeg, estourou, texto }.
 * Usa `criado_em` e `atualizado_em` (última etapa concluída); 25 s é o tempo típico de um pedido à IA.
 * Etapa com erro conta como concluída para o progresso.
 */
export function progressoDaTarefa(tarefa, agora = Date.now(), { segPorEtapa = 25 } = {}) {
  const etapas = tarefa?.etapas || [];
  const total = etapas.length;
  const feitas = etapas.filter((e) => e.situacao === 'pronto' || e.situacao === 'erro').length;
  const inicio = Date.parse(tarefa?.criado_em || '') || agora;
  const ultima = feitas ? Math.min(agora, Math.max(inicio, Date.parse(tarefa?.atualizado_em || '') || agora)) : inicio;
  const e = estimarEspera({ feitas, total, ateUltima: (ultima - inicio) / 1000, desdeUltima: Math.max(0, (agora - ultima) / 1000), segPorParte: segPorEtapa });
  const texto = total ? `Etapa ${Math.min(feitas + 1, total)} de ${total}${e.texto ? ` · ${e.texto}` : ''}` : '';
  return { feitas, total, fracao: total ? feitas / total : 0, restanteSeg: e.restanteSeg, estourou: e.estourou, texto };
}

/** Marca do estágio da tarefa: muda quando a etapa em andamento muda (ex.: sequência pronta → planejamento). */
export function estagioDaTarefa(tarefa) {
  const etapas = tarefa?.etapas || [];
  const atual = etapas.find((e) => e.situacao !== 'pronto' && e.situacao !== 'erro');
  return `${tarefa?.status}:${atual?.id || '-'}:${etapas.filter((e) => e.situacao === 'pronto').length}`;
}
