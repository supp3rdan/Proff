import { isDeepStrictEqual } from 'node:util';
// Camada de dados do Proff.
// - Produção (Vercel): Supabase, com a chave service_role (só no servidor).
// - Desenvolvimento/demonstração (DB_MEMORIA=1): tudo em memória, sem Supabase.
// O resto do backend só conversa com as funções exportadas aqui.

import { createClient } from '@supabase/supabase-js';
import { randomUUID, randomBytes } from 'node:crypto';
import { etapaDaSerie, MATERIA_PADRAO } from '../public/core/catalogo.js';

export const usarMemoria = () => process.env.DB_MEMORIA === '1';

/**
 * Endereço do projeto Supabase limpo: aceita o valor colado com espaços, sem "https://",
 * com barra no fim ou com caminhos como /rest/v1/ ou /auth/v1 (que causam "Invalid path").
 */
export function urlSupabase(valor = process.env.SUPABASE_URL) {
  let url = String(valor || '').trim().replace(/^["']|["']$/g, '');
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  // link do painel (supabase.com/dashboard/project/<ref>) → endereço da API do projeto
  const painel = url.match(/supabase\.com\/dashboard\/project\/([a-z0-9]+)/i);
  if (painel) return `https://${painel[1]}.supabase.co`;
  try {
    return new URL(url).origin;
  } catch {
    return url.replace(/\/+$/, '');
  }
}

/** Chave do ambiente sem espaços, quebras de linha ou aspas coladas por engano. */
export const chaveAmbiente = (nome) => String(process.env[nome] || '').trim().replace(/^["']|["']$/g, '');

let cliente = null;
function sb() {
  if (!cliente) {
    const url = urlSupabase();
    const chave = chaveAmbiente('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !chave) throw new Error('Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ou DB_MEMORIA=1 para testar).');
    cliente = createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return cliente;
}

/** O banco não tem uma coluna ou tabela nova (migration não rodada no Supabase). */
export const MIGRACAO_MATERIAS = '20261211000000_materias.sql';
export class ErroBancoDesatualizado extends Error {
  constructor(migracao = MIGRACAO_MATERIAS) {
    super(`O banco de dados precisa ser atualizado: rode supabase/migrations/${migracao} no SQL Editor do Supabase.`);
  }
}
const faltaColuna = (error, nomes) => new RegExp(`\\b(${nomes})\\b`, 'i').test(error?.message || '') && /column|coluna|schema cache|relation|does not exist/i.test(error?.message || '');
const faltaColunaDetalhes = (error) => faltaColuna(error, 'detalhes');
// colunas e tabela da migration de matérias (20261211)
const faltaMigracaoMaterias = (error) => faltaColuna(error, 'etapa|materia|materias|habilidades');

/** Erro do Supabase vira exceção com mensagem legível. */
function ok({ data, error }) {
  if (error && faltaMigracaoMaterias(error)) throw new ErroBancoDesatualizado();
  if (error) throw new Error(`Banco de dados: ${error.message}`);
  return data;
}

export const novoSlug = () => randomBytes(6).toString('base64url');

// ===========================================================================
// Implementação em memória (desenvolvimento e testes)
// ===========================================================================
const M = {
  usuarios: new Map(), // token -> {id, email}
  aulas: new Map(),
  tarefas: new Map(),
  turmas: new Map(),
  questoes: new Map(),
  sequencias: new Map(),
  resultados: [],
  curtidas: new Set(), // `${aula}:${prof}`
  avaliacoes: new Map(), // `${aula}:${prof}:${parte}` -> {...}
  cache: new Map(),
  eventos: [],
  uso: new Map(),
};
const agora = () => new Date().toISOString();
const copia = (o) => (o == null ? o : structuredClone(o));

/** Login de mentira para a demonstração: qualquer e-mail vira um professor. */
export function loginMemoria(email) {
  const existente = [...M.usuarios.values()].find((u) => u.email === email);
  const usuario = existente || { id: randomUUID(), email };
  const token = `demo-${randomBytes(12).toString('hex')}`;
  M.usuarios.set(token, usuario);
  return { token, usuario };
}

// ===========================================================================
// Autenticação
// ===========================================================================
export async function usuarioDoToken(token) {
  if (!token) return null;
  if (usarMemoria()) return M.usuarios.get(token) || null;
  const { data, error } = await sb().auth.getUser(token);
  if (error || !data?.user) return null;
  return { id: data.user.id, email: data.user.email };
}

// ===========================================================================
// Aulas
// ===========================================================================
const CAMPOS_LISTA = 'id, turma_id, etapa, serie, materia, habilidades, assunto, nivel, bimestre, titulo, publica, comunidade, slug, origem_id, criado_em, atualizado_em';

/** Aulas e questões salvas antes da migration de matérias eram de Matemática do Ensino Médio. */
const materiaDe = (linha) => linha.materia || MATERIA_PADRAO;

// Listas não baixam o `estado` (plano, slides, prova e aula interativa: centenas de KB por aula; com muitas aulas a
// lista levava ~30 s). Só um campo pequeno de cada parte, pelo caminho do JSON, para os selos "✓ Plano ✓ Slides…".
export const CAMPOS_RESUMO_ESTADO = [
  'r_plano:estado->plano->etapas->0->>nome',
  'r_slides:estado->slides->slides->0->>tipo',
  'r_prova:estado->prova->questoes->0->>numero',
  'r_quiz:estado->interativa->jogos->quiz->0->>correta',
  'r_vf:estado->interativa->jogos->verdadeiro_falso->0->>verdadeiro',
].join(', ');

/** Selos de uma linha da lista: do `estado` (modo memória) ou dos campos resumidos (Supabase). */
export function resumoAula(a) {
  const e = a.estado;
  const tem = e
    ? { plano: Boolean(e.plano), slides: Boolean(e.slides?.slides?.length), prova: Boolean(e.prova), interativa: Boolean(e.interativa?.jogos) }
    : { plano: a.r_plano != null, slides: a.r_slides != null, prova: a.r_prova != null, interativa: a.r_quiz != null || a.r_vf != null };
  const { estado, r_plano, r_slides, r_prova, r_quiz, r_vf, ...resto } = a;
  return { ...resto, estado: undefined, tem };
}

/**
 * Consulta de lista de aulas com os campos resumidos; se o PostgREST recusar o caminho do JSON, repete com o
 * `estado` inteiro (mais lento, mas funciona). `aplicar` recebe a consulta base e devolve a consulta com filtros.
 */
async function listarAulasResumidas(extras, aplicar) {
  const r = await aplicar(sb().from('aulas').select(`${CAMPOS_LISTA}, ${CAMPOS_RESUMO_ESTADO}${extras}`));
  if (!r.error) return r.data || [];
  console.warn('[db] lista resumida indisponível, usando o estado completo:', r.error.message);
  return ok(await aplicar(sb().from('aulas').select(`${CAMPOS_LISTA}, estado${extras}`)));
}

function paginaSQL(q, cursor, limite) {
  if (cursor) q = q.or(`atualizado_em.lt.${cursor.data},and(atualizado_em.eq.${cursor.data},id.lt.${cursor.id})`);
  return q.order('atualizado_em', { ascending: false }).order('id', { ascending: false }).limit(limite);
}

function paginaMemoria(lista, cursor, limite) {
  return lista.filter((a) => !cursor || a.atualizado_em < cursor.data ||
      (a.atualizado_em === cursor.data && a.id < cursor.id))
    .sort((a, b) => b.atualizado_em.localeCompare(a.atualizado_em) || b.id.localeCompare(a.id))
    .slice(0, limite);
}

export async function listarAulas(professorId, { turmaId, bimestre, busca, materia, serie, cursor, limite = 200 } = {}) {
  if (usarMemoria()) {
    return paginaMemoria([...M.aulas.values()]
      .filter((a) => a.professor_id === professorId)
      .filter((a) => !turmaId || a.turma_id === turmaId)
      .filter((a) => !bimestre || a.bimestre === Number(bimestre))
      .filter((a) => !materia || materiaDe(a) === materia)
      .filter((a) => !serie || a.serie === Number(serie))
      .filter((a) => !busca || `${a.assunto} ${a.titulo || ''}`.toLowerCase().includes(busca.toLowerCase())),
      cursor, limite).map((a) => resumoAula(copia(a)));
  }
  const linhas = await listarAulasResumidas('', (base) => {
    let q = paginaSQL(base.eq('professor_id', professorId), cursor, limite);
    if (turmaId) q = q.eq('turma_id', turmaId);
    if (bimestre) q = q.eq('bimestre', Number(bimestre));
    if (materia) q = q.eq('materia', materia);
    if (serie) q = q.eq('serie', Number(serie));
    if (busca) q = q.or(`assunto.ilike.%${busca.replace(/[%,()]/g, ' ')}%,titulo.ilike.%${busca.replace(/[%,()]/g, ' ')}%`);
    return q;
  });
  return linhas.map(resumoAula);
}

/** Aulas por turma ({ turma_id: n }) sem baixar as aulas: `GET turmas` roda em quase toda tela. */
export async function contarAulasPorTurma(professorId) {
  if (!usarMemoria()) {
    const grupos = ok(await sb().rpc('contar_aulas_turma', { p_professor: professorId }));
    return Object.fromEntries(grupos.map((g) => [g.turma_id, Number(g.total)]));
  }
  const linhas = [...M.aulas.values()].filter((a) => a.professor_id === professorId);
  const contagem = {};
  for (const { turma_id: t } of linhas) if (t) contagem[t] = (contagem[t] || 0) + 1;
  return contagem;
}

export async function obterAula(id) {
  if (usarMemoria()) return copia(M.aulas.get(id)) || null;
  return ok(await sb().from('aulas').select('*').eq('id', id).maybeSingle());
}

export async function obterAulaPorSlug(slug) {
  if (usarMemoria()) return copia([...M.aulas.values()].find((a) => a.slug === slug && a.publica)) || null;
  return ok(await sb().from('aulas').select('*').eq('slug', slug).eq('publica', true).maybeSingle());
}

export async function criarAula(dados) {
  const aula = {
    id: randomUUID(), turma_id: null, observacoes: '', nivel: 'regular', bimestre: null, titulo: null,
    etapa: etapaDaSerie(dados.serie), materia: MATERIA_PADRAO, habilidades: [],
    revisao: 0, estado: {}, origem_id: null, publica: false, comunidade: false, slug: null,
    criado_em: agora(), atualizado_em: agora(), ...dados,
  };
  if (usarMemoria()) {
    M.aulas.set(aula.id, copia(aula));
    return aula;
  }
  const { id, criado_em, atualizado_em, ...campos } = aula;
  return ok(await sb().from('aulas').insert(campos).select('*').single());
}

export class Conflito extends Error {
  constructor() { super('A aula mudou durante a edição. Recarregue a página antes de tentar novamente.'); }
}

// Compare e troque pela revisão. Só reaplica alterações em partes independentes.
export async function atualizarAula(base, campos, concluirWorker) {
  const { id } = base;
  const { estado, ...metadados } = campos;
  const partes = Object.keys(estado || {}).filter((k) => !isDeepStrictEqual(estado[k], base.estado[k]));
  const dependencias = new Set(partes);
  for (const grupo of [['prova', 'questoes', 'versoes', 'correcao', 'verificacao'], ['slides', 'secoes', 'materiais', 'interativa']]) {
    if (partes.some((k) => grupo.includes(k))) grupo.forEach((k) => dependencias.add(k));
  }
  if (partes.length) dependencias.add('plano');
  let atual = base;
  for (let i = 0; i < 4; i++) {
    if (!atual || atual.professor_id !== base.professor_id ||
        Object.keys(metadados).some((k) => !isDeepStrictEqual(atual[k], base[k])) ||
        [...dependencias].some((k) => !isDeepStrictEqual(atual.estado[k], base.estado[k]))) throw new Conflito();
    const dados = { ...metadados };
    if (partes.length) {
      dados.estado = { ...atual.estado };
      for (const k of partes) dados.estado[k] = estado[k];
    }
    if (concluirWorker) {
      const resultado = await concluirWorker(dados, atual.revisao);
      if (resultado !== 'conflito') return resultado === 'ok';
    } else if (usarMemoria()) {
      const a = M.aulas.get(id);
      if (a && a.revisao === atual.revisao) {
        Object.assign(a, copia(dados), { revisao: a.revisao + 1, atualizado_em: agora() });
        return copia(a);
      }
    } else {
      const salva = ok(await sb().from('aulas').update(dados).eq('id', id)
        .eq('professor_id', base.professor_id).eq('revisao', atual.revisao).select('*').maybeSingle());
      if (salva) return salva;
    }
    atual = await obterAula(id);
  }
  throw new Conflito();
}

export async function excluirAula(id) {
  if (usarMemoria()) {
    M.aulas.delete(id);
    return;
  }
  ok(await sb().from('aulas').delete().eq('id', id));
}

export async function listarComunidade({ serie, busca, materia, cursor, limite = 100 } = {}) {
  let lista;
  if (usarMemoria()) {
    lista = [...M.aulas.values()].filter((a) => a.comunidade).map(copia);
  } else {
    lista = await listarAulasResumidas(', professor_id', (base) => {
      let q = paginaSQL(base.eq('comunidade', true), cursor, limite);
      if (serie) q = q.eq('serie', Number(serie));
      if (materia) q = q.eq('materia', materia);
      if (busca) q = q.ilike('assunto', `%${busca.replace(/[%,()]/g, ' ')}%`);
      return q;
    });
  }
  if (usarMemoria()) lista = paginaMemoria(lista
    .filter((a) => !serie || a.serie === Number(serie))
    .filter((a) => !materia || materiaDe(a) === materia)
    .filter((a) => !busca || a.assunto.toLowerCase().includes(busca.toLowerCase())), cursor, limite);
  const curtidas = await contarCurtidas(lista.map((a) => a.id));
  return lista.map((a) => ({ ...resumoAula(a), professor_id: a.professor_id, curtidas: curtidas[a.id] || 0 }));
}

// ===========================================================================
// Tarefas (fila)
// ===========================================================================
export async function criarTarefa(dados) {
  const t = { id: randomUUID(), status: 'pendente', etapas: [], erro: null, travada_ate: null, aula_id: null, sequencia_id: null, criado_em: agora(), atualizado_em: agora(), ...dados };
  if (usarMemoria()) {
    const ativa = [...M.tarefas.values()].find((a) => a.tipo === t.tipo && a.aula_id === t.aula_id &&
      a.sequencia_id === t.sequencia_id && ['pendente', 'rodando'].includes(a.status));
    if (ativa) return copia(ativa);
    M.tarefas.set(t.id, copia(t));
    return t;
  }
  const { id, criado_em, atualizado_em, ...campos } = t;
  const r = await sb().from('tarefas').insert(campos).select('*').single();
  if (r.error?.code === '23505') {
    const ativa = (await tarefasAtivas({ aulaId: t.aula_id, sequenciaId: t.sequencia_id })).find((a) => a.tipo === t.tipo);
    if (ativa) return ativa;
    throw new Conflito();
  }
  return ok(r);
}

export async function obterTarefa(id) {
  if (usarMemoria()) return copia(M.tarefas.get(id)) || null;
  return ok(await sb().from('tarefas').select('*').eq('id', id).maybeSingle());
}

function posseValida(t, tarefa) {
  return t?.status === 'rodando' && t.travada_ate === tarefa.travada_ate && Date.parse(t.travada_ate) > Date.now();
}

export async function marcarGerando(tarefa) {
  if (usarMemoria()) {
    const t = M.tarefas.get(tarefa.id);
    if (!posseValida(t, tarefa)) return false;
    t.etapas = copia(tarefa.etapas);
    return true;
  }
  return Boolean(ok(await sb().from('tarefas').update({ etapas: tarefa.etapas })
    .eq('id', tarefa.id).eq('travada_ate', tarefa.travada_ate).gt('travada_ate', agora()).select('id').maybeSingle()));
}

async function concluir(tarefa, fim, efeito) {
  if (!usarMemoria()) {
    return ok(await sb().rpc('concluir_etapa', { p_id: tarefa.id, p_posse: tarefa.travada_ate, p_fim: fim, p_efeito: efeito }));
  }
  const t = M.tarefas.get(tarefa.id);
  if (!posseValida(t, tarefa)) return 'expirada';
  if (efeito.dados && t.aula_id) {
    const a = M.aulas.get(t.aula_id);
    if (!a || a.revisao !== efeito.revisao || t.professor_id !== a.professor_id) return 'conflito';
    Object.assign(a, copia(efeito.dados), { revisao: a.revisao + 1, atualizado_em: agora() });
    for (const q of efeito.questoes || []) {
      const id = randomUUID();
      M.questoes.set(id, { ...copia(q), id, criado_em: agora() });
    }
  } else if (efeito.dados) {
    const s = M.sequencias.get(t.sequencia_id);
    if (!s || !isDeepStrictEqual(s.detalhes, efeito.detalhes) || !isDeepStrictEqual(s.itens, efeito.itens)) return 'conflito';
    Object.assign(s, copia(efeito.dados));
  }
  Object.assign(t, copia(fim), { travada_ate: null, atualizado_em: agora() });
  return 'ok';
}

export async function concluirEtapa(tarefa, fim, alvo, efeito = {}) {
  if (efeito.aula) {
    return atualizarAula(alvo, efeito.aula, (dados, revisao) =>
      concluir(tarefa, fim, { dados, revisao, questoes: efeito.questoes || [] }));
  }
  const resultado = await concluir(tarefa, fim, efeito.sequencia
    ? { dados: efeito.sequencia, detalhes: alvo.detalhes, itens: alvo.itens } : {});
  if (resultado === 'conflito') throw new Conflito();
  return resultado === 'ok';
}

export async function paradas() {
  const limite = new Date(Date.now() - 60000).toISOString();
  if (usarMemoria()) return [...M.tarefas.values()].filter((t) => ['rodando', 'pendente'].includes(t.status) && t.atualizado_em < limite);
  return ok(await sb().from('tarefas').select('id,status,travada_ate,atualizado_em')
    .in('status', ['rodando', 'pendente']).lt('atualizado_em', limite)
    .or(`travada_ate.is.null,travada_ate.lt.${agora()}`).order('atualizado_em').limit(5));
}

/** Pega a tarefa para executar uma etapa; null se outro worker já estiver nela. */
export async function travarTarefa(id, segundos) {
  if (usarMemoria()) {
    const t = M.tarefas.get(id);
    if (!t || !['pendente', 'rodando'].includes(t.status)) return null;
    if (t.travada_ate && new Date(t.travada_ate) > new Date()) return null;
    Object.assign(t, { status: 'rodando', travada_ate: new Date(Date.now() + segundos * 1000).toISOString(), atualizado_em: agora() });
    return copia(t);
  }
  const linhas = ok(await sb().rpc('travar_tarefa', { p_tarefa: id, p_segundos: segundos }));
  return linhas?.[0] || null;
}

export async function tarefasAtivas({ aulaId, sequenciaId }) {
  if (usarMemoria()) {
    return [...M.tarefas.values()]
      .filter((t) => ['pendente', 'rodando'].includes(t.status) && (aulaId ? t.aula_id === aulaId : t.sequencia_id === sequenciaId))
      .map(copia);
  }
  let q = sb().from('tarefas').select('*').in('status', ['pendente', 'rodando']);
  q = aulaId ? q.eq('aula_id', aulaId) : q.eq('sequencia_id', sequenciaId);
  return ok(await q);
}

// ===========================================================================
// Turmas
// ===========================================================================
export async function listarTurmas(professorId) {
  if (usarMemoria()) return [...M.turmas.values()].filter((t) => t.professor_id === professorId).map(copia);
  return ok(await sb().from('turmas').select('*').eq('professor_id', professorId).order('nome'));
}

export async function obterTurma(id) {
  if (usarMemoria()) return copia(M.turmas.get(id)) || null;
  return ok(await sb().from('turmas').select('*').eq('id', id).maybeSingle());
}

export async function criarTurma(dados) {
  const t = { id: randomUUID(), ano_letivo: new Date().getFullYear(), etapa: etapaDaSerie(dados.serie), materias: [], criado_em: agora(), ...dados };
  if (usarMemoria()) {
    M.turmas.set(t.id, copia(t));
    return t;
  }
  const { id, criado_em, ...campos } = t;
  return ok(await sb().from('turmas').insert(campos).select('*').single());
}

export async function excluirTurma(id) {
  if (usarMemoria()) {
    M.turmas.delete(id);
    for (const a of M.aulas.values()) if (a.turma_id === id) a.turma_id = null;
    return;
  }
  ok(await sb().from('turmas').delete().eq('id', id));
}

// ===========================================================================
// Banco de questões
// ===========================================================================
export async function inserirQuestoes(lista) {
  if (!lista.length) return [];
  const linhas = lista.map((q) => ({ id: randomUUID(), criado_em: agora(), ...q }));
  if (usarMemoria()) {
    linhas.forEach((q) => M.questoes.set(q.id, copia(q)));
    return linhas;
  }
  return ok(await sb().from('questoes').insert(linhas.map(({ id, criado_em, ...q }) => q)).select('*'));
}

export async function listarQuestoes(professorId, { serie, busca, tipo, materia, habilidade, nivel } = {}) {
  if (usarMemoria()) {
    return [...M.questoes.values()]
      .filter((q) => q.professor_id === professorId)
      .filter((q) => !serie || q.serie === Number(serie))
      .filter((q) => !tipo || q.tipo === tipo)
      .filter((q) => !materia || materiaDe(q) === materia)
      .filter((q) => !habilidade || (q.habilidades || []).includes(habilidade))
      .filter((q) => !nivel || q.nivel === nivel)
      .filter((q) => !busca || `${q.assunto} ${q.enunciado}`.toLowerCase().includes(busca.toLowerCase()))
      .sort((a, b) => b.criado_em.localeCompare(a.criado_em))
      .slice(0, 200)
      .map(copia);
  }
  let q = sb().from('questoes').select('*').eq('professor_id', professorId).order('criado_em', { ascending: false }).limit(200);
  if (serie) q = q.eq('serie', Number(serie));
  if (tipo) q = q.eq('tipo', tipo);
  if (materia) q = q.eq('materia', materia);
  if (habilidade) q = q.contains('habilidades', [habilidade]);
  if (nivel) q = q.eq('nivel', nivel);
  if (busca) {
    const b = busca.replace(/[%,()]/g, ' ');
    q = q.or(`assunto.ilike.%${b}%,enunciado.ilike.%${b}%`);
  }
  return ok(await q);
}

export async function obterQuestoes(ids, professorId) {
  if (!ids.length) return [];
  if (usarMemoria()) return ids.map((id) => M.questoes.get(id)).filter((q) => q && q.professor_id === professorId).map(copia);
  return ok(await sb().from('questoes').select('*').in('id', ids).eq('professor_id', professorId));
}

export async function excluirQuestao(id, professorId) {
  if (usarMemoria()) {
    if (M.questoes.get(id)?.professor_id === professorId) M.questoes.delete(id);
    return;
  }
  ok(await sb().from('questoes').delete().eq('id', id).eq('professor_id', professorId));
}

// ===========================================================================
// Sequências (bimestre)
// ===========================================================================
export async function criarSequencia(dados) {
  const s = { id: randomUUID(), itens: [], titulo: null, turma_id: null, bimestre: null, etapa: etapaDaSerie(dados.serie), materia: MATERIA_PADRAO, detalhes: {}, criado_em: agora(), ...dados };
  if (usarMemoria()) {
    M.sequencias.set(s.id, copia(s));
    return s;
  }
  const { id, criado_em, ...campos } = s;
  const r = await sb().from('sequencias').insert(campos).select('*').single();
  if (r.error && faltaColunaDetalhes(r.error) && !faltaMigracaoMaterias(r.error)) {
    // banco antigo: cria sem a coluna nova (a lista de aulas continua funcionando)
    const { detalhes, ...semDetalhes } = campos;
    return { detalhes: {}, ...ok(await sb().from('sequencias').insert(semDetalhes).select('*').single()) };
  }
  return { detalhes: {}, ...ok(r) };
}

export async function listarSequencias(professorId) {
  if (usarMemoria()) return [...M.sequencias.values()].filter((s) => s.professor_id === professorId).sort((a, b) => b.criado_em.localeCompare(a.criado_em)).map(copia);
  return ok(await sb().from('sequencias').select('*').eq('professor_id', professorId).order('criado_em', { ascending: false }));
}

export async function obterSequencia(id) {
  if (usarMemoria()) return copia(M.sequencias.get(id)) || null;
  return ok(await sb().from('sequencias').select('*').eq('id', id).maybeSingle());
}

export async function atualizarSequencia(id, campos) {
  if (usarMemoria()) {
    Object.assign(M.sequencias.get(id), copia(campos));
    return copia(M.sequencias.get(id));
  }
  const r = await sb().from('sequencias').update(campos).eq('id', id).select('*').single();
  if (r.error && faltaColunaDetalhes(r.error)) throw new ErroBancoDesatualizado('20261125000000_planejamento_detalhado.sql');
  return { detalhes: {}, ...ok(r) };
}

export async function excluirSequencia(id) {
  if (usarMemoria()) {
    M.sequencias.delete(id);
    return;
  }
  ok(await sb().from('sequencias').delete().eq('id', id));
}

// ===========================================================================
// Resultados dos alunos
// ===========================================================================
export async function enviarResultado(aula, tentativa, apelido, acertos, total, detalhes) {
  if (usarMemoria()) {
    const atual = M.aulas.get(aula.id);
    if (!atual?.publica || atual.revisao !== aula.revisao) return 409;
    const linhas = M.resultados.filter((r) => r.aula_id === aula.id);
    if (linhas.some((r) => r.tentativa === tentativa)) return 200;
    const desde = Date.now() - 600000;
    if (linhas.filter((r) => Date.parse(r.criado_em) > desde).length >= 300) return 429;
    M.resultados.push({ id: randomUUID(), aula_id: aula.id, tentativa, apelido, acertos, total, detalhes, criado_em: agora() });
    return 200;
  }
  return ok(await sb().rpc('enviar_resultado', {
    p_aula: aula.id, p_revisao: aula.revisao, p_tentativa: tentativa, p_apelido: apelido,
    p_acertos: acertos, p_total: total, p_detalhes: detalhes,
  }));
}

export async function listarResultados(aulaIds) {
  if (!aulaIds.length) return [];
  if (usarMemoria()) return M.resultados.filter((r) => aulaIds.includes(r.aula_id)).map(copia);
  return ok(await sb().from('resultados').select('*').in('aula_id', aulaIds).order('criado_em', { ascending: false }).limit(2000));
}

// ===========================================================================
// Comunidade: curtidas
// ===========================================================================
export async function alternarCurtida(aulaId, professorId) {
  const chave = `${aulaId}:${professorId}`;
  if (usarMemoria()) {
    if (M.curtidas.has(chave)) M.curtidas.delete(chave);
    else M.curtidas.add(chave);
    return M.curtidas.has(chave);
  }
  const existe = ok(await sb().from('curtidas').select('aula_id').eq('aula_id', aulaId).eq('professor_id', professorId).maybeSingle());
  if (existe) {
    ok(await sb().from('curtidas').delete().eq('aula_id', aulaId).eq('professor_id', professorId));
    return false;
  }
  ok(await sb().from('curtidas').insert({ aula_id: aulaId, professor_id: professorId }));
  return true;
}

export async function contarCurtidas(aulaIds) {
  const contagem = {};
  if (!aulaIds.length) return contagem;
  if (usarMemoria()) {
    for (const c of M.curtidas) {
      const [aula] = c.split(':');
      if (aulaIds.includes(aula)) contagem[aula] = (contagem[aula] || 0) + 1;
    }
    return contagem;
  }
  for (const { aula_id } of ok(await sb().from('curtidas').select('aula_id').in('aula_id', aulaIds))) {
    contagem[aula_id] = (contagem[aula_id] || 0) + 1;
  }
  return contagem;
}

export async function minhasCurtidas(professorId) {
  if (usarMemoria()) return [...M.curtidas].filter((c) => c.endsWith(`:${professorId}`)).map((c) => c.split(':')[0]);
  return ok(await sb().from('curtidas').select('aula_id').eq('professor_id', professorId)).map((c) => c.aula_id);
}

// ===========================================================================
// Avaliação do conteúdo (👍/👎) e referências para os prompts
// ===========================================================================
export async function salvarAvaliacao({ aula_id, professor_id, parte, nota, comentario }) {
  const linha = { aula_id, professor_id, parte, nota, comentario: comentario || null };
  if (usarMemoria()) {
    M.avaliacoes.set(`${aula_id}:${professor_id}:${parte}`, { ...linha, criado_em: agora() });
    return linha;
  }
  return ok(await sb().from('avaliacoes_conteudo').upsert(linha, { onConflict: 'aula_id,professor_id,parte' }).select('*').single());
}

export async function avaliacoesDaAula(aulaId, professorId) {
  if (usarMemoria()) return [...M.avaliacoes.values()].filter((a) => a.aula_id === aulaId && a.professor_id === professorId).map(copia);
  return ok(await sb().from('avaliacoes_conteudo').select('parte, nota, comentario').eq('aula_id', aulaId).eq('professor_id', professorId));
}

/**
 * Aula bem avaliada (👍 no plano) da mesma matéria, série e assunto parecido, de qualquer
 * professor, para servir de exemplo no prompt do plano.
 */
export async function aulaDeReferencia(professorId, serie, assunto, materia = MATERIA_PADRAO) {
  const termo = assunto.split(/\s+/).filter((p) => p.length > 3)[0] || assunto;
  let candidatas;
  if (usarMemoria()) {
    const boas = new Set([...M.avaliacoes.values()].filter((a) => a.parte === 'plano' && a.nota === 1).map((a) => a.aula_id));
    candidatas = [...M.aulas.values()].filter((a) => a.professor_id === professorId && boas.has(a.id));
  } else {
    const boas = ok(await sb().from('avaliacoes_conteudo').select('aula_id').eq('professor_id', professorId).eq('parte', 'plano').eq('nota', 1).limit(500)).map((a) => a.aula_id);
    if (!boas.length) return null;
    candidatas = ok(await sb().from('aulas').select('id, serie, materia, assunto, estado').eq('professor_id', professorId).in('id', boas.slice(0, 200)).eq('serie', Number(serie)).eq('materia', materia).ilike('assunto', `%${termo.replace(/[%,()]/g, ' ')}%`).limit(5));
  }
  const a = candidatas.find((c) => c.serie === Number(serie) && materiaDe(c) === materia && c.assunto.toLowerCase().includes(termo.toLowerCase()) && c.estado?.plano);
  return a ? copia(a.estado.plano) : null;
}

// ===========================================================================
// IA: cache, eventos e uso diário
// ===========================================================================
export async function lerCache(chave) {
  const desde = new Date(Date.now() - 86400000).toISOString();
  if (usarMemoria()) {
    const linha = M.cache.get(chave);
    return linha?.criado_em > desde ? copia(linha.resposta) : null;
  }
  const linha = ok(await sb().from('cache_ia').select('resposta, usos').gt('criado_em', desde).eq('chave', chave).maybeSingle());
  if (!linha) return null;
  sb().from('cache_ia').update({ usos: linha.usos + 1 }).eq('chave', chave).then(() => {}, () => {});
  return linha.resposta;
}

export async function gravarCache(chave, tarefa, resposta) {
  if (usarMemoria()) {
    M.cache.set(chave, { tarefa, criado_em: agora(), resposta: copia(resposta) });
    return;
  }
  ok(await sb().from('cache_ia').upsert({ chave, tarefa, resposta, criado_em: agora() }, { onConflict: 'chave' }));
}

export async function registrarEvento(evento) {
  if (usarMemoria()) {
    M.eventos.push({ ...evento, criado_em: agora() });
    return;
  }
  ok(await sb().from('eventos_ia').insert(evento));
}

/** {provedor: taxa de erro 0..1} nos últimos minutos. */
export async function saudeProvedores(minutos = 30) {
  let linhas;
  if (usarMemoria()) {
    const desde = new Date(Date.now() - minutos * 60000).toISOString();
    const grupos = {};
    for (const e of M.eventos.filter((e) => e.criado_em > desde)) {
      grupos[e.provedor] ||= { provedor: e.provedor, total: 0, erros: 0 };
      grupos[e.provedor].total++;
      if (!e.ok) grupos[e.provedor].erros++;
    }
    linhas = Object.values(grupos);
  } else {
    linhas = ok(await sb().rpc('saude_provedores', { p_minutos: minutos }));
  }
  return Object.fromEntries(linhas.map((l) => [l.provedor, { total: Number(l.total), taxaErro: Number(l.erros) / Math.max(1, Number(l.total)) }]));
}

/** Dia de hoje no fuso de Manaus (UTC-4, sem horário de verão): o limite diário vira à meia-noite de lá. */
export const diaDeHoje = (agora = Date.now()) => new Date(agora - 4 * 3600 * 1000).toISOString().slice(0, 10);

export async function registrarUso(professorId) {
  if (usarMemoria()) {
    const chave = `${professorId}:${diaDeHoje()}`;
    M.uso.set(chave, (M.uso.get(chave) || 0) + 1);
    return M.uso.get(chave);
  }
  return ok(await sb().rpc('registrar_uso', { p_professor: professorId }));
}

/** Pedidos à IA feitos hoje pelo professor (para mostrar quantos ainda restam). */
export async function usoDoDia(professorId) {
  if (usarMemoria()) return M.uso.get(`${professorId}:${diaDeHoje()}`) || 0;
  const linha = ok(await sb().from('uso_diario').select('chamadas').eq('professor_id', professorId).eq('dia', diaDeHoje()).maybeSingle());
  return linha?.chamadas || 0;
}
