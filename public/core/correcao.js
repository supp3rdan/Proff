// Correção em lote das questões de múltipla escolha, desempenho por habilidade BNCC e sugestões de
// reforço. Tudo por código (sem IA). Roda no servidor e no navegador (sem DOM, sem node:*).
//
// Formato de entrada, uma linha por aluno (versão opcional, A se omitida):
//   Ana: A C B D
//   12 (B): ACBD
//   Bruno; B; A-CD          ("-" ou "." = em branco)
// Use o primeiro nome ou o número de chamada: nada de dados sensíveis.

import { notasRevisadas, chaveDoNome } from './discursivas.js?v=__VERSAO__';

export const LIMITE_ALUNOS = 80;
export const CORTE_REFORCO = 0.6;
const LETRAS = 'ABCDE';

/**
 * O que o servidor apaga quando o gabarito muda (trocar/editar/adicionar questão, novas versões): as versões A/B e a
 * correção em lote. Devolve a lista em português para o aviso ao professor (vazia = nada a perder).
 */
export function perdasAoMudarGabarito(estado = {}) {
  return [estado.versoes && 'as versões A e B', estado.correcao?.alunos?.length && 'a correção em lote',
    Object.values(estado.correcao?.discursivas || {}).some((l) => l.length) && 'a correção das discursivas'].filter(Boolean);
}

/** As respostas salvas de volta no formato de colar ("Ana (B): A - C"), para o professor editar. */
export const textoDosAlunos = (alunos = []) => alunos
  .map((a) => `${a.nome}${a.versao === 'B' ? ' (B)' : ''}: ${a.respostas.map((r) => r || '-').join(' ')}`)
  .join('\n');

/**
 * O que mostrar na caixa de texto da correção. Se a última tentativa teve linhas com erro, vale o que o
 * professor colou (ele precisa ver e corrigir essas linhas); senão, as respostas salvas.
 */
export const textoDaCaixaDeCorrecao = (alunosSalvos, rascunho) => (rascunho?.erros?.length ? rascunho.texto : textoDosAlunos(alunosSalvos));

/** Questões de múltipla escolha na ordem da versão, cada uma com o número da questão original. */
function multiplasDaVersao(prova, versoes, versao) {
  const lista = versao === 'B' && versoes?.B ? versoes.B : (versoes?.A || prova.questoes.map((q) => ({ ...q, original: q.numero })));
  return lista.filter((q) => q.tipo === 'multipla').map((q) => ({ original: q.original ?? q.numero, resposta: letra(q.resposta) }));
}

const letra = (texto) => String(texto ?? '').trim().toUpperCase().match(/^\(?([A-E])\b/)?.[1] || null;

/** Lê o texto colado pelo professor. Devolve { alunos, erros } (erros = linhas que não deu para ler). */
export function lerRespostasEmLote(texto, prova, versoes) {
  const alunos = [];
  const erros = [];
  const linhas = String(texto || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const [i, linha] of linhas.entries()) {
    if (alunos.length >= LIMITE_ALUNOS) {
      erros.push(`Mais de ${LIMITE_ALUNOS} alunos: as linhas a partir da ${i + 1} foram ignoradas.`);
      break;
    }
    // nome, versão opcional e respostas: "Ana (B): ACBD" | "Ana; B; ACBD" | "Ana: A C B D"
    const m = linha.match(/^(.+?)\s*(?:\(([AB])\)|[;,]\s*([AB])\s*(?=[;,:]))?\s*[:;,]\s*([A-Ea-e.\-\s;,]+)$/);
    if (!m) {
      erros.push(`Linha ${i + 1}: use o formato "Nome: A C B D".`);
      continue;
    }
    const nome = m[1].trim().slice(0, 40);
    const versao = (m[2] || m[3] || 'A').toUpperCase();
    if (versao === 'B' && !versoes?.B) {
      erros.push(`Linha ${i + 1}: a versão B ainda não foi criada.`);
      continue;
    }
    const respostas = m[4].toUpperCase().replace(/[\s;,]/g, '').split('').map((c) => (LETRAS.includes(c) ? c : null));
    const esperadas = multiplasDaVersao(prova, versoes, versao).length;
    if (respostas.length !== esperadas) {
      erros.push(`Linha ${i + 1} (${nome}): ${respostas.length} respostas, mas a versão ${versao} tem ${esperadas} questões de múltipla escolha.`);
      continue;
    }
    alunos.push({ nome, versao, respostas });
  }
  return { alunos, erros };
}

/** Corrige cada aluno: acertos por questão original (true/false/null = em branco). */
export function corrigirLote(alunos, prova, versoes) {
  return alunos.map((a) => {
    const questoes = multiplasDaVersao(prova, versoes, a.versao);
    const porQuestao = {};
    questoes.forEach((q, i) => {
      porQuestao[q.original] = a.respostas[i] == null ? null : a.respostas[i] === q.resposta;
    });
    const acertos = Object.values(porQuestao).filter((v) => v === true).length;
    return { ...a, porQuestao, acertos, total: questoes.length };
  });
}

/**
 * Habilidade de cada questão: a que a questão traz (conferida com o plano) ou, se o plano tem uma só,
 * essa. Sem informação, a questão entra em "Sem habilidade indicada" (nada é atribuído por palpite).
 */
export function habilidadeDaQuestao(q, plano) {
  const codigos = (plano?.habilidades_bncc || []).map((h) => h.codigo);
  if (q.habilidade && (codigos.includes(q.habilidade) || q.habilidade_do_banco)) return q.habilidade; // do banco: código oficial, de outra aula
  return codigos.length === 1 ? codigos[0] : null;
}

const SEM_HABILIDADE = 'Sem habilidade indicada';

/**
 * Painel da correção: média, questões, habilidades, alunos e sugestões de reforço.
 * `correcao` (opcional) traz as discursivas: só as notas revisadas pelo professor entram, valendo de 0 a 1 cada.
 */
export function resumoDaCorrecao(corrigidos, prova, plano, correcao = null) {
  const notas = notasRevisadas(correcao).filter((n) => prova.questoes.some((q) => q.numero === n.numero && q.tipo === 'discursiva'));
  const multiplas = prova.questoes.filter((q) => q.tipo === 'multipla');
  const descricao = Object.fromEntries([
    ...prova.questoes.filter((q) => q.habilidade_do_banco).map((q) => [q.habilidade, q.habilidade_texto]),
    ...(plano?.habilidades_bncc || []).map((h) => [h.codigo, h.descricao]),
  ]);
  const porQuestao = multiplas.map((q) => {
    const respostas = corrigidos.map((a) => a.porQuestao[q.numero]).filter((v) => v !== undefined);
    const certas = respostas.filter((v) => v === true).length;
    return { numero: q.numero, habilidade: habilidadeDaQuestao(q, plano), acertos: certas, total: respostas.length, percentual: respostas.length ? certas / respostas.length : null };
  });
  for (const q of prova.questoes.filter((x) => x.tipo === 'discursiva')) {
    const dela = notas.filter((n) => n.numero === q.numero);
    if (!dela.length) continue;
    const soma = dela.reduce((s, n) => s + n.nota, 0);
    porQuestao.push({ numero: q.numero, habilidade: habilidadeDaQuestao(q, plano), discursiva: true, acertos: soma, total: dela.length, percentual: soma / dela.length });
  }
  porQuestao.sort((a, b) => a.numero - b.numero);
  const grupos = new Map();
  for (const q of porQuestao) {
    const chave = q.habilidade || SEM_HABILIDADE;
    const g = grupos.get(chave) || { codigo: q.habilidade, descricao: descricao[q.habilidade] || '', questoes: [], acertos: 0, total: 0 };
    g.questoes.push(q.numero);
    g.acertos += q.acertos;
    g.total += q.total;
    grupos.set(chave, g);
  }
  const porHabilidade = [...grupos.values()].map((g) => ({ ...g, percentual: g.total ? g.acertos / g.total : null }));
  // cada discursiva revisada soma até 1 ponto; aluno que só tem discursiva também aparece
  const porAluno = new Map(corrigidos.map((a) => [chaveDoNome(a.nome), { nome: a.nome, versao: a.versao, acertos: a.acertos, total: a.total }]));
  for (const n of notas) {
    const chave = chaveDoNome(n.nome);
    const a = porAluno.get(chave) || { nome: n.nome, versao: '—', acertos: 0, total: 0 };
    porAluno.set(chave, { ...a, acertos: a.acertos + n.nota, total: a.total + 1 });
  }
  const alunos = [...porAluno.values()].map((a) => ({ ...a, acertos: Math.round(a.acertos * 100) / 100, percentual: a.total ? a.acertos / a.total : 0 }));
  const media = alunos.length ? alunos.reduce((s, a) => s + a.percentual, 0) / alunos.length : null;

  const fracas = porHabilidade.filter((h) => h.percentual != null && h.percentual < CORTE_REFORCO);
  const questoesFracas = porQuestao.filter((q) => q.percentual != null && q.percentual < CORTE_REFORCO);
  const grupoReforco = alunos.filter((a) => a.percentual < CORTE_REFORCO).map((a) => a.nome);
  const sugestoes = [];
  for (const h of fracas.filter((x) => x.codigo)) {
    sugestoes.push(`Retome ${h.codigo} (${Math.round(h.percentual * 100)}% de acerto nas questões ${h.questoes.join(', ')}): crie uma versão de reforço desta aula e use as questões erradas como exemplo resolvido.`);
  }
  if (questoesFracas.length && !fracas.some((h) => h.codigo)) {
    sugestoes.push(`Corrija com a turma as questões ${questoesFracas.map((q) => q.numero).join(', ')}, com menos de ${Math.round(CORTE_REFORCO * 100)}% de acerto.`);
  }
  if (grupoReforco.length) sugestoes.push(`Grupo de reforço (abaixo de ${Math.round(CORTE_REFORCO * 100)}%): ${grupoReforco.join(', ')}.`);
  if (alunos.length && !sugestoes.length) sugestoes.push('A turma foi bem em todas as habilidades: siga para o próximo conteúdo ou use a versão avançada.');

  return { alunos, media, porQuestao, porHabilidade, sugestoes, grupoReforco };
}

/** Desempenho da turma por habilidade, somando as correções de várias aulas. */
export function habilidadesDaTurma(aulas) {
  const total = new Map();
  for (const a of aulas) {
    const c = a.estado?.correcao;
    if (!a.estado?.prova || !(c?.alunos?.length || notasRevisadas(c).length)) continue;
    const r = resumoDaCorrecao(c.alunos || [], a.estado.prova, a.estado.plano, c);
    for (const h of r.porHabilidade.filter((x) => x.codigo)) {
      const g = total.get(h.codigo) || { codigo: h.codigo, descricao: h.descricao, acertos: 0, total: 0, aulas: 0 };
      g.acertos += h.acertos;
      g.total += h.total;
      g.aulas += 1;
      total.set(h.codigo, g);
    }
  }
  return [...total.values()]
    .map((g) => ({ ...g, percentual: g.total ? g.acertos / g.total : null }))
    .sort((a, b) => (a.percentual ?? 1) - (b.percentual ?? 1));
}
