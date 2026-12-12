// Regras puras dos jogos da aula interativa (leitura de números, pontuação, rastreio de erros, chave do progresso).
// Autocontido (sem imports): também é embutido na página do aluno por montar.js, que troca "export function" por "function".
// Por isso só use `export function` aqui (nada de `export const`).

/**
 * Lê o número que o aluno digitou: "12,5", "12.5", "R$ 1.250,50", "1 250". Devolve NaN se estiver vazio ou não for número
 * (atenção: Number('') é 0, então o vazio é tratado antes).
 */
export function lerNumeroDigitado(texto) {
  const limpo = String(texto == null ? '' : texto).replace(/\s/g, '').replace('R$', '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (!limpo || !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(limpo)) return NaN;
  return Number(limpo);
}

/** Mensagem amigável quando o campo do desafio está vazio ou não é um número ('' se estiver tudo certo). */
export function mensagemDeEntradaInvalida(texto) {
  if (Number.isFinite(lerNumeroDigitado(texto))) return '';
  if (!String(texto == null ? '' : texto).trim()) return 'Digite um número para conferir (ex.: 12,5).';
  return 'Não entendi essa resposta. Digite só o número, com vírgula ou ponto nos decimais (ex.: 12,5), sem letras nem unidade.';
}

/** O ponto do desafio só vale para quem acerta de primeira (a ajuda na tela diz isso). */
export function pontuaNoDesafio(acertou, tentativas) {
  return Boolean(acertou) && tentativas === 1;
}

/**
 * Texto de retorno do desafio depois de uma conferência válida. `tentativas` já conta a atual; `resposta` já formatada.
 * Devolve { tipo: 'ok'|'nao', texto, encerrado }.
 */
export function retornoDoDesafio({ acertou, tentativas, maxTentativas = 2, resposta }) {
  if (acertou) {
    return {
      tipo: 'ok',
      encerrado: true,
      texto: tentativas === 1
        ? `✅ Isso mesmo! A resposta é ${resposta}. Ponto garantido!`
        : `✅ Isso mesmo! A resposta é ${resposta}. Sem ponto desta vez: o ponto vale só para quem acerta de primeira.`,
    };
  }
  if (tentativas >= maxTentativas) return { tipo: 'nao', encerrado: true, texto: `❌ A resposta é ${resposta}.` };
  const restam = maxTentativas - tentativas;
  return {
    tipo: 'nao',
    encerrado: false,
    texto: `🤔 Ainda não. Você tem mais ${restam} tentativa${restam > 1 ? 's' : ''}, mas o ponto só vale para quem acerta de primeira.`,
  };
}

/** Erros do jogo de associar pares, contados POR TERMO da esquerda (trocar de termo não herda os erros do anterior). */
export function criarRastreadorDePares() {
  const erros = {};
  return {
    errar(indice) { erros[indice] = (erros[indice] || 0) + 1; },
    /** Acertou o par: devolve se foi sem nenhum erro e zera o termo. */
    acertar(indice) { const semErro = !erros[indice]; delete erros[indice]; return semErro; },
    errosDo(indice) { return erros[indice] || 0; },
  };
}

/** Chave do progresso no navegador: distingue aulas de mesmo título geradas no mesmo dia (usa o endereço do link da aula). */
export function chaveDoProgresso(dados) {
  const meta = (dados && dados.meta) || {};
  const identificador = (dados && dados.envio && dados.envio.url) || meta.titulo || 'aula';
  return 'proff-aula:' + identificador + ':' + (meta.gerado_em || '');
}

/** Limites do gráfico de barras; null se não há valores (evita Math.max() de lista vazia e escala NaN). */
export function limitesDoGrafico(valores, referencia) {
  const lista = (valores || []).filter((v) => Number.isFinite(v));
  if (!lista.length) return null;
  const todos = [...lista, ...((referencia || []).filter((v) => Number.isFinite(v))), 0];
  const max = Math.max(...todos);
  const min = Math.min(...todos);
  return { max, min, faixa: max - min || 1 };
}
