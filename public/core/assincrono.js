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

/** Marca do estágio da tarefa: muda quando a etapa em andamento muda (ex.: sequência pronta → planejamento). */
export function estagioDaTarefa(tarefa) {
  const etapas = tarefa?.etapas || [];
  const atual = etapas.find((e) => e.situacao !== 'pronto' && e.situacao !== 'erro');
  return `${tarefa?.status}:${atual?.id || '-'}:${etapas.filter((e) => e.situacao === 'pronto').length}`;
}
