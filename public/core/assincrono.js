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

/** Texto com algo além de espaços? (Campos obrigatórios não aceitam só espaços.) */
export const preenchido = (valor) => String(valor ?? '').trim().length > 0;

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
 * Progresso e tempo estimado de uma tarefa: { feitas, total, fracao, restanteSeg, texto }.
 * Estima pela média das etapas já concluídas (desde `criado_em`); antes da 1ª etapa, usa `segPorEtapa` (padrão 25 s,
 * o tempo típico de um pedido à IA). Etapa com erro conta como concluída para o progresso.
 */
export function progressoDaTarefa(tarefa, agora = Date.now(), { segPorEtapa = 25 } = {}) {
  const etapas = tarefa?.etapas || [];
  const total = etapas.length;
  const feitas = etapas.filter((e) => e.situacao === 'pronto' || e.situacao === 'erro').length;
  const inicio = Date.parse(tarefa?.criado_em || '') || agora;
  const decorrido = Math.max(0, (agora - inicio) / 1000);
  // várias etapas rodam ao mesmo tempo: sem histórico, a estimativa divide pelo que está em andamento
  const juntas = Math.max(1, etapas.filter((e) => e.situacao === 'gerando').length);
  const media = feitas ? Math.max(3, decorrido / feitas) : segPorEtapa / juntas;
  const restanteSeg = total && feitas < total ? Math.round(media * (total - feitas)) : 0;
  const tempo = !restanteSeg ? '' : restanteSeg < 60 ? 'falta menos de 1 min' : `faltam cerca de ${Math.max(1, Math.round(restanteSeg / 60))} min`;
  const texto = total ? `Etapa ${Math.min(feitas + 1, total)} de ${total}${tempo ? ` · ${tempo}` : ''}` : '';
  return { feitas, total, fracao: total ? feitas / total : 0, restanteSeg, texto };
}

/** Marca do estágio da tarefa: muda quando a etapa em andamento muda (ex.: sequência pronta → planejamento). */
export function estagioDaTarefa(tarefa) {
  const etapas = tarefa?.etapas || [];
  const atual = etapas.find((e) => e.situacao !== 'pronto' && e.situacao !== 'erro');
  return `${tarefa?.status}:${atual?.id || '-'}:${etapas.filter((e) => e.situacao === 'pronto').length}`;
}

/** Espera `promessa` por até `ms`: { valor } se respondeu a tempo, { demorou: true } se não (ela continua por trás). */
export function comPrazo(promessa, ms) {
  let relogio;
  const prazo = new Promise((ok) => { relogio = setTimeout(() => ok({ demorou: true }), ms); });
  return Promise.race([Promise.resolve(promessa).then((valor) => ({ valor })), prazo]).finally(() => clearTimeout(relogio));
}

/** Falha de rede do navegador (cada um usa um texto diferente, em inglês). */
export const ehFalhaDeRede = (mensagem) => /failed to fetch|networkerror|load failed|network request failed|fetch failed/i.test(String(mensagem || ''));
