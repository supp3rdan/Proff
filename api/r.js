// API do Proff (uma função só na Vercel, para caber no limite do plano grátis).
// Rota no parâmetro ?rota=... (a Vercel reescreve /v1/<rota> para cá; ver vercel.json).
//
// Tudo exige login (Supabase Auth), menos: status, login-demo, publica/* e worker (segredo interno).

import { readFile } from 'node:fs/promises';
import { timingSafeEqual } from 'node:crypto';
import * as db from '../lib/db.js';
import { CorpoInvalido, enviarJSON, enviarHTML, lerCorpo, tokenDaRequisicao } from '../lib/http.js';
import { clienteServidor, provedoresConfigurados, ErroLimite } from '../lib/ia.js';
import { iniciarTarefa, processar, retomarSeParada } from '../lib/tarefas.js';
import { pontuacao, versaoJogos, resumirResultados } from '../lib/resultados.js';
import { ErroEntrada, regerarSlide, regerarQuestao, NIVEIS_VALIDOS, entradaDaAula, validarEntrada, conferirBncc, LIMITES } from '../public/core/gerador.js';
import { lerRespostasEmLote, corrigirLote, resumoDaCorrecao, habilidadesDaTurma } from '../public/core/correcao.js';
import { validarNovaAula, validarNovaTurma, validarNovaSequencia, validarConsultaBncc, validarCorrecao } from '../lib/validacao.js';
import { validarQuestoesDaMateria } from '../public/core/validadores.js';
import { IDS_MATERIAS, MATERIA_PADRAO, TODAS_AS_SERIES, parteDisponivel, nomeMateria, etapaDaSerie } from '../public/core/catalogo.js';
import { habilidadesDe, textoCurto, relacaoDoAssunto, avisarAssuntoForaDaSerie, FONTE_BNCC } from '../public/core/bncc.js';
import { ErroLLM } from '../public/core/llm.js';
import { dadosDaPagina } from '../public/core/interativa.js';
import { criarVersoes } from '../public/core/versoes.js';
import { montarPaginaInterativa } from '../public/interativa/montar.js';

export const config = { maxDuration: 300 };

class ErroHttp extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}
const naoEncontrado = (o = 'Item') => new ErroHttp(404, `${o} não encontrado.`);

// ---------------------------------------------------------------------------
// utilidades
// ---------------------------------------------------------------------------
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = (v) => {
  if (!UUID.test(String(v || ''))) throw new ErroHttp(400, 'Identificador inválido.');
  return String(v);
};
const texto = (v, max) => String(v ?? '').trim().slice(0, max);
const inteiro = (v, min, max) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Math.round(Number(v));
  if (!Number.isFinite(n) || n < min || n > max) throw new ErroHttp(400, `Valor fora do intervalo (${min} a ${max}).`);
  return n;
};
const tamanhoJson = (v) => Buffer.byteLength(JSON.stringify(v ?? null));

async function exigirUsuario(req) {
  const usuario = await db.usuarioDoToken(tokenDaRequisicao(req));
  if (!usuario) throw new ErroHttp(401, 'Faça login para continuar.');
  return usuario;
}

async function aulaDoProfessor(aulaId, usuario) {
  const aula = await db.obterAula(id(aulaId));
  if (!aula || aula.professor_id !== usuario.id) throw naoEncontrado('Aula');
  return aula;
}

async function turmaDoProfessor(turmaId, usuario) {
  if (!turmaId) return null;
  const turma = await db.obterTurma(id(turmaId));
  if (!turma || turma.professor_id !== usuario.id) throw naoEncontrado('Turma');
  return turma;
}

function segredoInterno(req) {
  const esperado = Buffer.from(process.env.WORKER_SECRET || '');
  const recebido = Buffer.from(String(req.headers['x-worker-secret'] || ''));
  return esperado.length > 0 && esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
}

/** Filtros de lista (?materia=&serie=): valor fora do catálogo é ignorado. */
const filtroMateria = (v) => (IDS_MATERIAS.includes(v) ? v : null);
const filtroSerie = (v) => (TODAS_AS_SERIES.includes(Number(v)) ? Number(v) : null);
const filtroHabilidade = (v) => (/^E[FM][0-9A-Z]{6,8}$/.test(String(v || '').toUpperCase()) ? String(v).toUpperCase() : null);

const DIFICULDADES = ['fácil', 'médio', 'difícil'];

// Só partes pedagógicas conhecidas. Campos novos ficam privados por padrão.
function conteudoDaCopia(estado) {
  return Object.fromEntries(['visao', 'plano', 'materiais', 'secoes', 'slides', 'questoes', 'prova', 'interativa']
    .filter((parte) => Object.hasOwn(estado, parte)).map((parte) => [parte, estado[parte]]));
}

/** Campos de matéria de uma aula (aulas antigas: Matemática do Ensino Médio). */
const camposDeMateria = (a) => ({ etapa: a.etapa || etapaDaSerie(a.serie), materia: a.materia || MATERIA_PADRAO, habilidades: a.habilidades || [] });

/** Lê os arquivos da página interativa do disco (no servidor). */
const lerArquivoDaPagina = (caminho) => readFile(new URL(`../public/interativa/${caminho}`, import.meta.url), 'utf8');

// ---------------------------------------------------------------------------
// rotas
// ---------------------------------------------------------------------------
const ROTAS = [];
const rota = (metodo, padrao, fn) => ROTAS.push({ metodo, partes: padrao.split('/'), fn });

function casar(metodo, caminho) {
  const partes = caminho.split('/').filter(Boolean);
  for (const r of ROTAS) {
    if (r.metodo !== metodo || r.partes.length !== partes.length) continue;
    const params = {};
    if (r.partes.every((p, i) => (p.startsWith(':') ? ((params[p.slice(1)] = decodeURIComponent(partes[i])), true) : p === partes[i]))) {
      return { fn: r.fn, params };
    }
  }
  return null;
}

// ---------- público ----------
rota('GET', 'status', async () => ({
  proff: true,
  modo: 'servidor',
  autenticacao: db.usarMemoria() ? 'demo' : 'supabase',
  supabase: db.usarMemoria() ? null : { url: db.urlSupabase(), anonKey: db.chaveAmbiente('SUPABASE_ANON_KEY') },
  provedores: provedoresConfigurados(),
  limiteDiario: Number(process.env.LIMITE_DIARIO || 400),
}));

rota('POST', 'login-demo', async ({ corpo }) => {
  if (!db.usarMemoria()) throw new ErroHttp(404, 'Indisponível.');
  const email = texto(corpo.email, 120).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new ErroHttp(400, 'E-mail inválido.');
  return db.loginMemoria(email);
});

// habilidades oficiais da BNCC de uma matéria numa série (?materia=historia&serie=7)
// ?assunto=: só a relação do assunto com a BNCC (aviso na nova aula), sem a lista inteira
rota('GET', 'bncc', async ({ query }) => {
  const { materia, serie, assunto } = validarConsultaBncc(query);
  const lista = habilidadesDe({ materia, serie });
  if (assunto) {
    const etapa = etapaDaSerie(serie);
    const relacao = relacaoDoAssunto(lista, assunto);
    const avisar = avisarAssuntoForaDaSerie({ etapa, materia, relacao });
    // onde o assunto aparece: outras séries da mesma etapa (ajuda a corrigir a escolha)
    const outrasSeries = avisar
      ? TODAS_AS_SERIES.filter((s) => s !== serie && etapaDaSerie(s) === etapa && relacaoDoAssunto(habilidadesDe({ materia, serie: s }), assunto).pontos > 0)
      : [];
    return { materia, serie, assunto, relacao: { ...relacao, avisar, outrasSeries } };
  }
  return {
    materia,
    serie,
    fonte: FONTE_BNCC,
    habilidades: lista.map((h) => ({ codigo: h.codigo, texto: h.texto, resumo: textoCurto(h), componente: h.componente, competencia: h.competencia })),
  };
});

// worker: só chamadas internas com o segredo
// Recuperação diária independente do navegador. Vercel envia CRON_SECRET via Bearer.
rota('GET', 'worker', async ({ req }) => {
  const esperado = Buffer.from(process.env.CRON_SECRET || '');
  const recebido = Buffer.from(tokenDaRequisicao(req));
  if (!esperado.length || esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) throw new ErroHttp(401, 'Não autorizado.');
  const tarefas = await db.paradas();
  const retomadas = await Promise.all(tarefas.map(retomarSeParada));
  return { retomadas: retomadas.filter(Boolean).length };
});

rota('POST', 'worker', async ({ req, corpo }) => {
  if (!segredoInterno(req)) throw new ErroHttp(401, 'Não autorizado.');
  processar(id(corpo.tarefa));
  return { aceito: true, _status: 202 };
});

// página pública da aula interativa (link e QR Code)
rota('GET', 'publica/:slug', async ({ params, res }) => {
  const aula = await db.obterAulaPorSlug(texto(params.slug, 20));
  if (!aula?.estado?.interativa?.jogos) {
    enviarHTML(res, 404, '<!DOCTYPE html><meta charset="utf-8"><title>Aula não encontrada</title><p style="font-family:system-ui;padding:2rem">Esta aula não está mais disponível.</p>');
    return null;
  }
  const dados = dadosDaPagina({ entrada: entradaDaAula(aula), plano: aula.estado.plano, visao: aula.estado.visao, deck: aula.estado.slides, interativa: aula.estado.interativa });
  dados.envio = { versao: versaoJogos(dados.jogos), url: `/v1/publica/${encodeURIComponent(aula.slug)}/resultado` };
  enviarHTML(res, 200, await montarPaginaInterativa(dados, { lerArquivo: lerArquivoDaPagina }));
  return null;
});

rota('POST', 'publica/:slug/resultado', async ({ params, corpo }) => {
  const aula = await db.obterAulaPorSlug(texto(params.slug, 20));
  if (!aula) throw naoEncontrado('Aula');
  const jogos = aula.estado?.interativa?.jogos;
  const apelido = texto(corpo.apelido, 40).replace(/[<>]/g, '').trim();
  const tentativa = id(corpo.tentativa).toLowerCase();
  if (!jogos || corpo.versao !== versaoJogos(jogos)) throw new ErroHttp(409, 'Atividade alterada. Reabra o link.');
  const nota = pontuacao(jogos, corpo.respostas);
  if (!apelido || !nota || ['total', 'acertos', 'erros'].some((k) => k in corpo)) throw new ErroHttp(400, 'Envio inválido.');
  const status = await db.enviarResultado(aula, tentativa, apelido, nota.acertos, nota.total, { erros: nota.erros, versao: corpo.versao });
  if (status === 429) throw new ErroHttp(429, 'Muitos envios agora. Tente em alguns minutos.');
  if (status !== 200) throw new ErroHttp(409, 'A atividade mudou. Tente novamente.');
  return { ok: true };
});

// ---------- aulas ----------
function paginacao(query, padrao) {
  const tamanho = query.limite ? inteiro(query.limite, 1, padrao) : padrao;
  const [data, uuid, ...extra] = (query.cursor || '').split('|');
  if (query.cursor && (extra.length || !/^\d{4}-\d{2}-\d{2}T[0-9:.]{8,15}(Z|[+-]\d{2}:\d{2})$/.test(data) || !Number.isFinite(Date.parse(data)))) {
    throw new ErroHttp(400, 'Cursor inválido.');
  }
  return { limite: tamanho + 1, cursor: data ? { data, id: id(uuid) } : null };
}

function pagina(aulas, limite) {
  const ultima = aulas[limite - 2];
  return { aulas: aulas.slice(0, limite - 1), proxima: aulas.length >= limite ? `${ultima.atualizado_em}|${ultima.id}` : null };
}

rota('GET', 'aulas', async ({ usuario, query }) => {
  const opcoes = paginacao(query, 200);
  return pagina(await db.listarAulas(usuario.id, {
    ...opcoes,
    turmaId: query.turma ? id(query.turma) : null,
    bimestre: query.bimestre ? inteiro(query.bimestre, 1, 4) : null,
    busca: texto(query.busca, 60),
    materia: filtroMateria(query.materia),
    serie: filtroSerie(query.serie),
  }), opcoes.limite);
});

rota('POST', 'aulas', async ({ usuario, corpo }) => {
  const entrada = validarNovaAula(corpo);
  const turma = await turmaDoProfessor(entrada.turma_id, usuario);
  let sequencia = null;
  if (entrada.sequencia_id) {
    sequencia = await db.obterSequencia(entrada.sequencia_id);
    if (!sequencia || sequencia.professor_id !== usuario.id) throw naoEncontrado('Sequência');
  }
  const aula = await db.criarAula({
    professor_id: usuario.id,
    turma_id: turma?.id || null,
    etapa: entrada.etapa,
    serie: Number(entrada.serie),
    materia: entrada.materia,
    habilidades: entrada.habilidades,
    assunto: entrada.assunto,
    observacoes: entrada.observacoes,
    nivel: entrada.nivel,
    bimestre: entrada.bimestre,
  });
  if (sequencia) {
    const ordem = entrada.ordem;
    const itens = sequencia.itens.map((i) => (i.ordem === ordem ? { ...i, aula_id: aula.id } : i));
    await db.atualizarSequencia(sequencia.id, { itens });
  }
  const tarefa = await iniciarTarefa({ tipo: 'plano', professorId: usuario.id, aula });
  return { aula, tarefa };
});

rota('GET', 'aulas/:id', async ({ usuario, params }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  const [tarefas, avaliacoes] = await Promise.all([db.tarefasAtivas({ aulaId: aula.id }), db.avaliacoesDaAula(aula.id, usuario.id)]);
  for (const t of tarefas) await retomarSeParada(t);
  return { aula, tarefas, avaliacoes };
});

rota('PATCH', 'aulas/:id', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  const campos = {};
  if ('titulo' in corpo) campos.titulo = texto(corpo.titulo, 150) || aula.assunto;
  if ('turma_id' in corpo) campos.turma_id = (await turmaDoProfessor(corpo.turma_id, usuario))?.id || null;
  if ('bimestre' in corpo) campos.bimestre = inteiro(corpo.bimestre, 1, 4);
  // edições do professor: substitui partes do conteúdo gerado
  const estado = { ...aula.estado };
  for (const parte of ['plano', 'slides', 'prova']) {
    if (!(parte in corpo)) continue;
    const lista = corpo[parte]?.[{ plano: 'etapas', slides: 'slides', prova: 'questoes' }[parte]];
    if (!Array.isArray(lista) || !lista.length || lista.some((item) => !item || typeof item !== 'object' || Array.isArray(item)) ||
        tamanhoJson(corpo[parte]) > 400000) throw new ErroHttp(400, `Conteúdo inválido: ${parte}.`);
    estado[parte] = corpo[parte];
    if (parte === 'prova') { estado.versoes = null; estado.correcao = null; } // a correção em lote usa o gabarito e as versões
    if (parte === 'plano' && corpo.plano.titulo) campos.titulo = texto(corpo.plano.titulo, 150);
    // habilidades editadas pelo professor: só códigos da lista oficial da matéria na série, com o texto oficial
    if (parte === 'plano' && Array.isArray(corpo.plano.habilidades_bncc)) {
      const { materia, serie } = camposDeMateria(aula);
      const oficiais = conferirBncc(corpo.plano.habilidades_bncc, habilidadesDe({ materia, serie: aula.serie ?? serie }), LIMITES.habilidades);
      estado.plano = { ...estado.plano, habilidades_bncc: oficiais };
      campos.habilidades = oficiais.map((h) => h.codigo);
    }
  }
  if (Object.keys(estado).length) campos.estado = estado;
  return { aula: await db.atualizarAula(aula, campos) };
});

rota('DELETE', 'aulas/:id', async ({ usuario, params }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  await db.excluirAula(aula.id);
  return { ok: true };
});

const PRE_REQUISITO = { slides: 'plano', prova: 'plano', interativa: 'slides' };

rota('POST', 'aulas/:id/gerar', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  const tipo = corpo.tipo;
  if (!['plano', 'slides', 'prova', 'interativa'].includes(tipo)) throw new ErroHttp(400, 'Tipo inválido.');
  const materia = aula.materia || MATERIA_PADRAO;
  if (!parteDisponivel(materia, tipo)) throw new ErroHttp(409, `Esta parte ainda está em preparação para ${nomeMateria(materia, aula.etapa)}.`);
  const ativas = await db.tarefasAtivas({ aulaId: aula.id });
  const mesma = ativas.find((t) => t.tipo === tipo);
  if (mesma) return { tarefa: mesma };

  const e = aula.estado || {};
  const pre = PRE_REQUISITO[tipo];
  if (pre === 'plano' && !e.plano) throw new ErroHttp(409, 'Gere o plano de aula primeiro.');
  if (pre === 'slides' && !e.slides?.slides?.length) throw new ErroHttp(409, 'Gere os slides primeiro.');

  const completo = { plano: Boolean(e.plano), slides: Boolean(e.slides), prova: Boolean(e.prova), interativa: Boolean(e.interativa?.jogos) }[tipo];
  const novo = Boolean(corpo.novo) || completo; // já estava pronto: gera outra versão
  if (novo) {
    const limpo = { ...e };
    if (tipo === 'plano') Object.assign(limpo, { visao: null, plano: null });
    if (tipo === 'slides') Object.assign(limpo, { secoes: {}, materiais: {}, slides: null, interativa: null });
    if (tipo === 'prova') Object.assign(limpo, { questoes: {}, prova: null, verificacao: null, versoes: null, correcao: null });
    if (tipo === 'interativa') limpo.interativa = null;
    Object.assign(aula, await db.atualizarAula(aula, { estado: limpo }));
  }
  const tarefa = await iniciarTarefa({ tipo, professorId: usuario.id, aula, semCache: novo });
  return { tarefa };
});

rota('POST', 'aulas/:id/duplicar', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  const nivel = corpo.nivel || aula.nivel;
  if (!NIVEIS_VALIDOS.includes(nivel)) throw new ErroHttp(400, 'Nível inválido.');
  // adaptar para outra série: mesma matéria; habilidades que não existem na nova série saem
  const origem = camposDeMateria(aula);
  const serie = corpo.serie != null && String(corpo.serie) !== String(aula.serie) ? String(corpo.serie) : String(aula.serie);
  const oficiais = new Set(habilidadesDe({ materia: origem.materia, serie }).map((h) => h.codigo));
  const destino = validarEntrada({ serie, materia: origem.materia, habilidades: origem.habilidades.filter((c) => oficiais.has(c)), assunto: aula.assunto, observacoes: aula.observacoes || '', nivel });
  const turmaId = 'turma_id' in corpo ? (corpo.turma_id ? (await turmaDoProfessor(corpo.turma_id, usuario)).id : null) : aula.turma_id;
  const mesmaVersao = nivel === aula.nivel && serie === String(aula.serie);
  const nova = await db.criarAula({
    professor_id: usuario.id, turma_id: turmaId, serie: destino.serie, etapa: destino.etapa, materia: destino.materia, habilidades: destino.habilidades,
    assunto: aula.assunto, observacoes: aula.observacoes,
    nivel, bimestre: aula.bimestre, titulo: mesmaVersao ? `${aula.titulo || aula.assunto} (cópia)` : null,
    estado: mesmaVersao ? conteudoDaCopia(aula.estado) : {}, origem_id: aula.id,
  });
  const tarefa = mesmaVersao ? null : await iniciarTarefa({ tipo: 'plano', professorId: usuario.id, aula: nova });
  return { aula: nova, tarefa };
});

rota('POST', 'aulas/:id/regerar-slide', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  const estado = structuredClone(aula.estado);
  const indice = inteiro(corpo.indice, 0, 200);
  const slide = estado.slides?.slides?.[indice];
  if (!slide) throw naoEncontrado('Slide');
  const llm = await clienteServidor({ professorId: usuario.id, semCache: true });
  const { slide: novo, provedor } = await regerarSlide(llm, entradaDaAula(aula), slide, estado.materiais?.[slide.secao], texto(corpo.pedido, 500));
  estado.slides.slides[indice] = novo;
  const lista = estado.secoes?.[slide.secao];
  const k = lista?.findIndex((s) => s.titulo === slide.titulo) ?? -1;
  if (k >= 0) lista[k] = novo;
  const salva = await db.atualizarAula(aula, { estado });
  return { aula: salva, slide: novo, provedor };
});

rota('POST', 'aulas/:id/regerar-questao', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  const estado = structuredClone(aula.estado);
  const numero = inteiro(corpo.numero, 1, 100);
  const k = estado.prova?.questoes?.findIndex((q) => q.numero === numero) ?? -1;
  if (k < 0) throw naoEncontrado('Questão');
  const llm = await clienteServidor({ professorId: usuario.id, semCache: true });
  const { questao, provedor } = await regerarQuestao(llm, entradaDaAula(aula), estado.prova.questoes[k], texto(corpo.pedido, 500));
  questao.verificacao = { confere: null, resposta_verificador: null, nova: true };
  if (camposDeMateria(aula).materia !== MATERIA_PADRAO) validarQuestoesDaMateria(camposDeMateria(aula).materia, [questao]);
  estado.prova.questoes[k] = questao;
  estado.versoes = null;
  estado.correcao = null;
  const salva = await db.atualizarAula(aula, { estado });
  await db.inserirQuestoes([{
    professor_id: usuario.id, aula_id: aula.id, serie: aula.serie, assunto: aula.assunto, tipo: questao.tipo, nivel: questao.nivel || null,
    etapa: camposDeMateria(aula).etapa, materia: camposDeMateria(aula).materia, habilidades: (estado.plano?.habilidades_bncc || []).map((h) => h.codigo).slice(0, 3),
    enunciado: questao.enunciado, alternativas: questao.alternativas, resposta: questao.resposta, resolucao: questao.resolucao,
  }]).catch(() => {});
  return { aula: salva, questao, provedor };
});

rota('POST', 'aulas/:id/versoes', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  if (!aula.estado?.prova) throw new ErroHttp(409, 'Gere a avaliação primeiro.');
  const versoes = criarVersoes(aula.estado.prova, `${aula.id}:${Date.now()}`);
  const salva = await db.atualizarAula(aula, { estado: { ...aula.estado, versoes, correcao: null } }); // nova versão B: a correção antiga perde a referência
  return { aula: salva, versoes };
});

rota('POST', 'aulas/:id/questoes-do-banco', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  const ids = (Array.isArray(corpo.ids) ? corpo.ids : []).slice(0, 30).map(id);
  const escolhidas = await db.obterQuestoes(ids, usuario.id);
  if (!escolhidas.length) throw new ErroHttp(400, 'Nenhuma questão selecionada.');
  const estado = structuredClone(aula.estado || {});
  const atuais = estado.prova?.questoes || [];
  const novas = escolhidas.map((q) => ({
    tipo: q.tipo, nivel: q.nivel, enunciado: q.enunciado, alternativas: q.alternativas || [], resposta: q.resposta,
    resolucao: q.resolucao || [], verificacao: { confere: null, resposta_verificador: null, do_banco: true },
  }));
  estado.prova = {
    titulo: estado.prova?.titulo || `Avaliação: ${aula.titulo || aula.assunto}`,
    instrucoes: estado.prova?.instrucoes || 'Leia com atenção. Nas questões discursivas, mostre os cálculos.',
    questoes: [...atuais, ...novas].map((q, i) => ({ ...q, numero: i + 1 })),
  };
  estado.versoes = null;
  estado.correcao = null;
  const salva = await db.atualizarAula(aula, { estado });
  return { aula: salva, prova: estado.prova };
});

rota('POST', 'aulas/:id/avaliar', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if (!['plano', 'slides', 'prova', 'interativa'].includes(corpo.parte)) throw new ErroHttp(400, 'Parte inválida.');
  const nota = Number(corpo.nota) === -1 ? -1 : 1;
  return { avaliacao: await db.salvarAvaliacao({ aula_id: aula.id, professor_id: usuario.id, parte: corpo.parte, nota, comentario: texto(corpo.comentario, 1000) }) };
});

rota('POST', 'aulas/:id/publicar', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  const campos = {};
  if ('publica' in corpo) {
    if (corpo.publica && !aula.estado?.interativa?.jogos) throw new ErroHttp(409, 'Gere a aula interativa primeiro.');
    campos.publica = Boolean(corpo.publica);
  }
  if ('comunidade' in corpo) {
    if (corpo.comunidade && !aula.estado?.plano) throw new ErroHttp(409, 'Gere o plano de aula primeiro.');
    campos.comunidade = Boolean(corpo.comunidade);
  }
  if ((campos.publica || campos.comunidade) && !aula.slug) campos.slug = db.novoSlug();
  return { aula: await db.atualizarAula(aula, campos) };
});

// correção em lote da prova (múltipla escolha) e painel por habilidade
rota('POST', 'aulas/:id/correcao', async ({ usuario, params, corpo }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  if ('revisao' in corpo && corpo.revisao !== aula.revisao) throw new db.Conflito();
  const { prova, versoes, plano } = aula.estado || {};
  if (!prova?.questoes?.some((q) => q.tipo === 'multipla')) throw new ErroHttp(409, 'Gere uma avaliação com questões de múltipla escolha primeiro.');
  const { texto: colado } = validarCorrecao(corpo);
  const { alunos, erros } = lerRespostasEmLote(colado, prova, versoes);
  if (colado.trim() && !alunos.length) throw new ErroHttp(400, erros[0] || 'Nenhuma linha válida.');
  const corrigidos = corrigirLote(alunos, prova, versoes);
  const correcao = corrigidos.length ? { alunos: corrigidos, atualizado_em: new Date().toISOString() } : null;
  const salva = await db.atualizarAula(aula, { estado: { ...aula.estado, correcao } });
  return { aula: salva, correcao, erros, resumo: correcao ? resumoDaCorrecao(corrigidos, prova, plano) : null };
});

rota('GET', 'aulas/:id/resultados', async ({ usuario, params }) => {
  const aula = await aulaDoProfessor(params.id, usuario);
  return resumirResultados(await db.listarResultados([aula.id]), aula.estado?.interativa?.jogos);
});

// ---------- tarefas ----------
async function tarefaDoProfessor(tarefaId, usuario) {
  const t = await db.obterTarefa(id(tarefaId));
  if (!t || t.professor_id !== usuario.id) throw naoEncontrado('Tarefa');
  return t;
}

rota('GET', 'tarefas/:id', async ({ usuario, params }) => {
  const tarefa = await tarefaDoProfessor(params.id, usuario);
  await retomarSeParada(tarefa);
  return { tarefa };
});

rota('POST', 'tarefas/:id/continuar', async ({ usuario, params }) => {
  const tarefa = await tarefaDoProfessor(params.id, usuario);
  return { retomada: await retomarSeParada(tarefa), tarefa };
});

// ---------- turmas ----------
// pedidos à IA que ainda restam hoje (o dia vira à meia-noite de Manaus)
rota('GET', 'uso', async ({ usuario }) => {
  const limite = Number(process.env.LIMITE_DIARIO || 400);
  const usadas = await db.usoDoDia(usuario.id);
  return { usadas, limite, restantes: Math.max(0, limite - usadas), dia: db.diaDeHoje() };
});

rota('GET', 'turmas', async ({ usuario }) => {
  const [turmas, porTurma] = await Promise.all([db.listarTurmas(usuario.id), db.contarAulasPorTurma(usuario.id)]);
  return { turmas: turmas.map((t) => ({ ...t, aulas: porTurma[t.id] || 0 })) };
});

rota('POST', 'turmas', async ({ usuario, corpo }) => ({
  turma: await db.criarTurma({ professor_id: usuario.id, ...validarNovaTurma(corpo) }),
}));

rota('DELETE', 'turmas/:id', async ({ usuario, params }) => {
  const turma = await turmaDoProfessor(params.id, usuario);
  await db.excluirTurma(turma.id);
  return { ok: true };
});

rota('GET', 'turmas/:id/painel', async ({ usuario, params }) => {
  const turma = await turmaDoProfessor(params.id, usuario);
  const aulas = (await db.listarAulas(usuario.id, { turmaId: turma.id }));
  const completas = await Promise.all(aulas.map((a) => db.obterAula(a.id)));
  const resultados = await db.listarResultados(aulas.map((a) => a.id));
  return {
    turma,
    habilidades: habilidadesDaTurma(completas),
    aulas: completas.map((a) => ({
      id: a.id, titulo: a.titulo || a.assunto, assunto: a.assunto, bimestre: a.bimestre, publica: a.publica, slug: a.slug,
      resumo: resumirResultados(resultados.filter((r) => r.aula_id === a.id), a.estado?.interativa?.jogos),
    })),
  };
});

// ---------- banco de questões ----------
rota('GET', 'questoes', async ({ usuario, query }) => ({
  questoes: await db.listarQuestoes(usuario.id, {
    serie: filtroSerie(query.serie),
    tipo: ['multipla', 'discursiva'].includes(query.tipo) ? query.tipo : null,
    busca: texto(query.busca, 60),
    materia: filtroMateria(query.materia),
    habilidade: filtroHabilidade(query.habilidade),
    nivel: DIFICULDADES.includes(query.nivel) ? query.nivel : null,
  }),
}));

rota('DELETE', 'questoes/:id', async ({ usuario, params }) => {
  await db.excluirQuestao(id(params.id), usuario.id);
  return { ok: true };
});

// ---------- bimestre (sequências) ----------
rota('GET', 'sequencias', async ({ usuario }) => ({ sequencias: await db.listarSequencias(usuario.id) }));

rota('POST', 'sequencias', async ({ usuario, corpo }) => {
  const turma = await turmaDoProfessor(corpo.turma_id, usuario);
  const dados = validarNovaSequencia(corpo, turma);
  const sequencia = await db.criarSequencia({ professor_id: usuario.id, ...dados, turma_id: turma?.id || null });
  if (dados.detalhes?.abrangencia === 'anual' && sequencia.detalhes?.abrangencia !== 'anual') {
    // banco sem a coluna `detalhes`: o anual não teria onde ficar
    await db.excluirSequencia(sequencia.id);
    throw new ErroHttp(503, 'O banco de dados precisa ser atualizado: rode supabase/migrations/20261125000000_planejamento_detalhado.sql no SQL Editor do Supabase.');
  }
  const tarefa = await iniciarTarefa({ tipo: 'sequencia', professorId: usuario.id, sequencia });
  return { sequencia, tarefa };
});

async function sequenciaDoProfessor(seqId, usuario) {
  const s = await db.obterSequencia(id(seqId));
  if (!s || s.professor_id !== usuario.id) throw naoEncontrado('Sequência');
  return s;
}

rota('GET', 'sequencias/:id', async ({ usuario, params }) => {
  const sequencia = await sequenciaDoProfessor(params.id, usuario);
  const tarefas = await db.tarefasAtivas({ sequenciaId: sequencia.id });
  for (const t of tarefas) await retomarSeParada(t);
  return { sequencia, tarefas };
});

/** Gera (ou gera de novo) só o planejamento detalhado de uma sequência que já tem a lista de aulas. */
rota('POST', 'sequencias/:id/detalhar', async ({ usuario, params }) => {
  const sequencia = await sequenciaDoProfessor(params.id, usuario);
  const anual = sequencia.detalhes?.abrangencia === 'anual';
  if (!anual && !sequencia.itens?.length) throw new ErroHttp(409, 'Espere a sequência de aulas ficar pronta.');
  const ativa = (await db.tarefasAtivas({ sequenciaId: sequencia.id }))[0];
  if (ativa) return { tarefa: ativa };
  const tarefa = await iniciarTarefa({ tipo: 'sequencia', professorId: usuario.id, sequencia, semCache: Boolean(sequencia.detalhes?.planejamento || sequencia.detalhes?.planejamento_anual) });
  return { tarefa };
});

/** Do planejamento anual para o bimestre: cria a sequência do bimestre com os conteúdos que o ano previu. */
rota('POST', 'sequencias/:id/bimestre', async ({ usuario, params, corpo }) => {
  const anual = await sequenciaDoProfessor(params.id, usuario);
  const plano = anual.detalhes?.planejamento_anual;
  if (anual.detalhes?.abrangencia !== 'anual' || !plano) throw new ErroHttp(409, 'Espere o planejamento anual ficar pronto.');
  const numero = inteiro(corpo.bimestre, 1, 4);
  const b = plano.bimestres?.find((x) => x.bimestre === numero);
  if (!numero || !b) throw new ErroHttp(400, 'Bimestre inválido (1 a 4).');
  const existente = anual.detalhes.bimestres_criados?.[numero];
  if (existente && await db.obterSequencia(existente).catch(() => null)) return { sequencia: { id: existente }, existente: true };
  const conteudos = b.conteudos.map((c) => `${c.tema}: ${c.topicos.join(', ')}`).join('; ').slice(0, 2000);
  const dados = validarNovaSequencia({ etapa: anual.etapa, serie: anual.serie, materia: anual.materia, turma_id: anual.turma_id, bimestre: numero, quantidade: corpo.quantidade, conteudos }, null);
  const sequencia = await db.criarSequencia({
    professor_id: usuario.id, ...dados, turma_id: anual.turma_id || null,
    detalhes: { origem_anual: anual.id, habilidades_do_ano: b.habilidades.map((h) => h.codigo) },
  });
  await db.atualizarSequencia(anual.id, { detalhes: { ...anual.detalhes, bimestres_criados: { ...(anual.detalhes.bimestres_criados || {}), [numero]: sequencia.id } } });
  const tarefa = await iniciarTarefa({ tipo: 'sequencia', professorId: usuario.id, sequencia });
  return { sequencia, tarefa };
});

/** Cabeçalho do documento .docx do planejamento (professor, escola, turma). */
rota('PATCH', 'sequencias/:id', async ({ usuario, params, corpo }) => {
  const s = await sequenciaDoProfessor(params.id, usuario);
  const cabecalho = { professor: texto(corpo.professor, 120), escola: texto(corpo.escola, 160), turma: texto(corpo.turma, 60) };
  const sequencia = await db.atualizarSequencia(s.id, { detalhes: { ...(s.detalhes || {}), cabecalho } });
  return { sequencia };
});

rota('DELETE', 'sequencias/:id', async ({ usuario, params }) => {
  const s = await sequenciaDoProfessor(params.id, usuario);
  await db.excluirSequencia(s.id);
  return { ok: true };
});

// ---------- comunidade ----------
rota('GET', 'comunidade', async ({ usuario, query }) => {
  const opcoes = paginacao(query, 100);
  const [linhas, minhas] = await Promise.all([
    db.listarComunidade({ ...opcoes, serie: filtroSerie(query.serie), busca: texto(query.busca, 60), materia: filtroMateria(query.materia) }),
    db.minhasCurtidas(usuario.id),
  ]);
  const { aulas, proxima } = pagina(linhas, opcoes.limite);
  return {
    proxima, aulas: aulas
      .map(({ publica, slug, id, serie, etapa, materia, habilidades, titulo, assunto, nivel, tem, curtidas, professor_id, criado_em, atualizado_em }) => ({
        id, serie, etapa, materia, habilidades, titulo, assunto, nivel, tem, curtidas, criado_em, atualizado_em,
        ...(publica && slug ? { publica, slug } : {}),
        minha: professor_id === usuario.id, curtida: minhas.includes(id),
      }))
      .sort((a, b) => b.curtidas - a.curtidas),
  };
});

async function aulaDaComunidade(aulaId) {
  const aula = await db.obterAula(id(aulaId));
  if (!aula?.comunidade) throw naoEncontrado('Aula');
  return aula;
}

rota('POST', 'comunidade/:id/curtir', async ({ usuario, params }) => {
  const aula = await aulaDaComunidade(params.id);
  return { curtida: await db.alternarCurtida(aula.id, usuario.id) };
});

rota('POST', 'comunidade/:id/usar', async ({ usuario, params }) => {
  const origem = await aulaDaComunidade(params.id);
  const aula = await db.criarAula({
    professor_id: usuario.id, serie: origem.serie, ...camposDeMateria(origem), assunto: origem.assunto, nivel: origem.nivel,
    titulo: origem.titulo, estado: conteudoDaCopia(origem.estado),
  });
  return { aula };
});

// ---------------------------------------------------------------------------
// handler
// ---------------------------------------------------------------------------
export default async function handler(req, res) {
  const url = new URL(req.url, 'http://local');
  const caminho = String(req.query?.rota ?? url.searchParams.get('rota') ?? '').replace(/^\/+|\/+$/g, '');
  const query = Object.fromEntries(url.searchParams);
  const achado = casar(req.method, caminho);
  if (!achado) return enviarJSON(res, 404, { erro: 'Rota não encontrada.' });

  try {
    const corpo = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await lerCorpo(req) : {};
    const publico = ['status', 'login-demo', 'bncc', 'worker'].includes(caminho) || caminho.startsWith('publica/');
    const usuario = publico ? null : await exigirUsuario(req);
    const resposta = await achado.fn({ req, res, usuario, params: achado.params, corpo, query });
    if (resposta === null) return; // já respondeu (HTML)
    const { _status = 200, ...dados } = resposta;
    return enviarJSON(res, _status, dados);
  } catch (erro) {
    if (erro instanceof db.Conflito) return enviarJSON(res, 409, { erro: erro.message });
    if (erro instanceof ErroHttp || erro instanceof CorpoInvalido) return enviarJSON(res, erro.status, { erro: erro.message });
    if (erro instanceof ErroEntrada) return enviarJSON(res, 400, { erro: erro.message });
    if (erro instanceof ErroLimite) return enviarJSON(res, 429, { erro: erro.message });
    if (erro instanceof ErroLLM) return enviarJSON(res, 503, { erro: erro.message });
    if (erro instanceof db.ErroBancoDesatualizado) return enviarJSON(res, 503, { erro: erro.message });
    console.error(`[api ${req.method} ${caminho}]`, erro);
    return enviarJSON(res, 500, { erro: 'Erro inesperado no servidor. Tente de novo.' });
  }
}
