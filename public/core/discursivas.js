// Correção de questões discursivas e redações com SUGESTÃO da IA (a nota é sempre do professor).
// Aqui ficam as regras puras: leitura do texto colado, critérios, conferência do que a IA devolveu e notas.
// Roda no servidor e no navegador (sem DOM, sem node:*).
//
// Uma resposta guardada em estado.correcao.discursivas[numero]:
//   { id, nome, texto, sugestao: { situacao, nota, criterios, alertas }, nota_final, revisada }
// Notas são frações de 0 a 1 (redação: pontos / 1000), para somar com a múltipla escolha.

import { RUBRICA_ENEM, NOTAS_ENEM, compararGrandezas } from './validadores.js?v=__VERSAO__';
import { materiaPorId } from './catalogo.js?v=__VERSAO__';

export const LIMITES_DISCURSIVAS = { alunos: 60, resposta: 2500, redacao: 6000, nome: 40, lote: 10 };
export const NIVEIS_CRITERIO = [0, 0.5, 1];
/** Diferença por competência que manda a redação para revisão quando há segunda opinião. */
export const DIVERGENCIA_ENEM = 80;

export const chaveDoNome = (nome) => String(nome || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** Critérios da questão: ideia central e justificativa; nas exatas, também conta e unidade. */
export function criteriosDaQuestao(materia) {
  const base = [
    { id: 'ideia', nome: 'Ideia central', pergunta: 'A resposta diz o que o gabarito pede?' },
    { id: 'justificativa', nome: 'Justificativa', pergunta: 'O aluno explica ou mostra como chegou à resposta?' },
  ];
  return materiaPorId(materia || 'matematica')?.exatas || (materia || 'matematica') === 'matematica'
    ? [...base, { id: 'conta', nome: 'Conta e unidade', pergunta: 'Os cálculos e as unidades estão certos?' }]
    : base;
}

/**
 * Lê as respostas coladas. Dois formatos:
 *   "Ana: resposta" (alunos separados por linha em branco), para respostas curtas;
 *   "# Ana" numa linha e o texto abaixo, para textos com vários parágrafos (obrigatório na redação).
 * Devolve { respostas: [{ nome, texto }], erros }.
 */
export function lerRespostasDiscursivas(colado, { redacao = false } = {}) {
  const texto = String(colado || '').replace(/\r\n?/g, '\n').trim();
  const respostas = [];
  const erros = [];
  if (!texto) return { respostas, erros };
  const comTitulo = /^#+\s*\S/m.test(texto);
  let blocos;
  if (comTitulo) {
    const partes = texto.split(/^#+[ \t]*(.+)$/m); // [antes, nome, texto, nome, texto…]
    if (partes[0].trim()) erros.push('O texto antes do primeiro "# Nome" foi ignorado.');
    blocos = [];
    for (let i = 1; i < partes.length; i += 2) blocos.push({ nome: partes[i], texto: partes[i + 1] });
  } else if (redacao) {
    return { respostas, erros: ['Comece cada redação com uma linha "# Nome do aluno" e cole o texto abaixo.'] };
  } else {
    blocos = texto.split(/\n[ \t]*\n+/).map((b, i) => {
      const m = b.trim().match(/^([^:\n]{1,60}):\s*([\s\S]+)$/);
      if (!m) erros.push(`Bloco ${i + 1}: use "Nome: resposta" e separe os alunos com uma linha em branco.`);
      return m ? { nome: m[1], texto: m[2] } : null;
    }).filter(Boolean);
  }
  const maximo = redacao ? LIMITES_DISCURSIVAS.redacao : LIMITES_DISCURSIVAS.resposta;
  const vistos = new Set();
  for (const b of blocos) {
    const nome = b.nome.replace(/\s+/g, ' ').trim().slice(0, LIMITES_DISCURSIVAS.nome);
    const corpo = String(b.texto || '').trim();
    const chave = chaveDoNome(nome);
    if (!chave || !corpo) { erros.push(`${nome || 'Aluno sem nome'}: sem texto.`); continue; }
    if (vistos.has(chave)) { erros.push(`${nome}: nome repetido, só a primeira resposta foi lida.`); continue; }
    if (corpo.length > maximo) { erros.push(`${nome}: texto com mais de ${maximo} caracteres.`); continue; }
    if (respostas.length >= LIMITES_DISCURSIVAS.alunos) { erros.push(`Mais de ${LIMITES_DISCURSIVAS.alunos} alunos: do(a) ${nome} em diante, cole em outra vez.`); break; }
    vistos.add(chave);
    respostas.push({ nome, texto: corpo });
  }
  return { respostas, erros };
}

const curto = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const semEspacos = (t) => String(t || '').toLowerCase().replace(/[\s"“”'‘’]+/g, ' ').trim();
/** O trecho citado pela IA só aparece se estiver mesmo no texto do aluno. */
export const trechoReal = (trecho, texto) => {
  const t = curto(trecho, 200);
  return t.length >= 3 && semEspacos(texto).includes(semEspacos(t)) ? t : '';
};
const nivelValido = (v, permitidos) => {
  const n = typeof v === 'string' ? Number(v.replace(',', '.')) : v;
  return typeof n === 'number' && permitidos.includes(n) ? n : null;
};

/** Confere a correção de UMA resposta discursiva. Nível fora da lista ou critério faltando = "revisar", sem nota. */
export function validarSugestaoDiscursiva(dados, { texto, questao, materia }) {
  const recebidos = Array.isArray(dados?.criterios) ? dados.criterios : [];
  const alertas = [];
  const criterios = criteriosDaQuestao(materia).map((c) => {
    const r = recebidos.find((x) => x?.id === c.id) || {};
    return { id: c.id, nome: c.nome, nivel: nivelValido(r.nivel, NIVEIS_CRITERIO), justificativa: curto(r.justificativa, 300), trecho: trechoReal(r.trecho, texto) };
  });
  const incompleta = criterios.some((c) => c.nivel === null);
  if (incompleta) alertas.push('A IA não avaliou todos os critérios: dê a nota você.');
  // valor com unidade: comparação por código, independente da IA
  const grandeza = materiaPorId(materia)?.exatas ? compararGrandezas(texto, questao?.resposta) : null;
  if (grandeza === false && !incompleta && criterios[0].nivel === 1) alertas.push('O valor escrito é diferente do gabarito, mas a IA considerou certo.');
  if (grandeza === true && !incompleta && criterios[0].nivel === 0) alertas.push('O valor escrito é igual ao do gabarito, mas a IA considerou errado.');
  const nota = incompleta ? null : Math.round((criterios.reduce((s, c) => s + c.nivel, 0) / criterios.length) * 100) / 100;
  return { situacao: alertas.length ? 'revisar' : 'ok', nota, criterios, alertas };
}

/** Confere a correção de UMA redação: 5 competências, só os níveis do ENEM, soma feita aqui. A IA nunca zera sozinha. */
export function validarSugestaoRedacao(dados, { texto }, segunda = null) {
  const ler = (d) => RUBRICA_ENEM.map((c, i) => {
    const lista = Array.isArray(d?.competencias) ? d.competencias : [];
    const r = lista.find((x) => Number(x?.numero) === i + 1) || {};
    return { id: `c${i + 1}`, nome: `${c.competencia}: ${c.nome}`, nivel: nivelValido(r.nivel, NOTAS_ENEM), justificativa: curto(r.justificativa, 400), trecho: trechoReal(r.trecho, texto) };
  });
  const criterios = ler(dados);
  const alertas = [];
  const incompleta = criterios.some((c) => c.nivel === null);
  if (incompleta) alertas.push('A IA devolveu nível inválido ou faltando: dê a nota você.');
  const zero = curto(dados?.possivel_zero, 200);
  if (zero) alertas.push(`Possível nota zero: ${zero}. Confira e decida.`);
  if (texto.length < 500) alertas.push('Texto curto: confira no papel se passa de 7 linhas.');
  if (segunda) {
    const outra = ler(segunda);
    const longe = criterios.map((c, i) => [i + 1, c.nivel, outra[i].nivel]).filter(([, a, b]) => a !== null && b !== null && Math.abs(a - b) >= DIVERGENCIA_ENEM);
    for (const [n, a, b] of longe) alertas.push(`Competência ${n}: um modelo deu ${a} e o outro ${b}.`);
  }
  const pontos = incompleta ? null : criterios.reduce((s, c) => s + c.nivel, 0);
  return { situacao: alertas.length ? 'revisar' : 'ok', nota: pontos === null ? null : pontos / 1000, criterios, alertas };
}

/** Junta as respostas novas às já corrigidas (mesmo nome = substitui). */
export function juntarRespostas(atuais = [], novas = []) {
  const chaves = new Set(novas.map((r) => chaveDoNome(r.nome)));
  return [...atuais.filter((r) => !chaves.has(chaveDoNome(r.nome))), ...novas].slice(-LIMITES_DISCURSIVAS.alunos);
}

/** Nota digitada pelo professor ("7,5" de 0 a 10, ou "840" de 0 a 1000 na redação) → fração; null se inválida. */
export function lerNota(valor, redacao) {
  const limpo = String(valor ?? '').trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null;
  const maximo = redacao ? 1000 : 10;
  const n = Number(limpo);
  return n <= maximo ? n / maximo : null;
}
export const mostrarNota = (fracao, redacao) => (fracao == null ? '—' : (fracao * (redacao ? 1000 : 10)).toLocaleString('pt-BR', { maximumFractionDigits: redacao ? 0 : 1 }));

/** Pedidos à IA que a correção vai usar (mostrado antes de começar). */
export const pedidosNecessarios = (n, { redacao, segunda } = {}) => (redacao ? n * (segunda ? 2 : 1) : Math.ceil(n / LIMITES_DISCURSIVAS.lote));

/** Notas já aceitas pelo professor: [{ numero, nome, nota }]. Só elas entram no painel. */
export const notasRevisadas = (correcao) => Object.entries(correcao?.discursivas || {})
  .flatMap(([numero, lista]) => lista.filter((r) => r.revisada && r.nota_final != null).map((r) => ({ numero: Number(numero), nome: r.nome, nota: r.nota_final })));
