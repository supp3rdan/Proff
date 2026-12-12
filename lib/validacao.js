// Validação das entradas da API com Zod (só servidor).
// Zod confere forma, tipos e tamanhos; as regras do catálogo (matéria existe na etapa,
// habilidade é da BNCC da série) ficam em public/core/gerador.js, que o navegador também usa.

import { z } from 'zod';
import { ErroEntrada, LIMITES, NIVEIS_VALIDOS, validarEntrada, validarTurmaEMateria } from '../public/core/gerador.js';
import { IDS_ETAPAS, IDS_MATERIAS, TODAS_AS_SERIES, MATERIA_PADRAO, etapaDaSerie } from '../public/core/catalogo.js';

/** Confere `dados` com o esquema; erro vira ErroEntrada (400) com a 1ª mensagem. */
export function validar(esquema, dados) {
  const r = esquema.safeParse(dados ?? {});
  if (!r.success) throw new ErroEntrada(r.error.issues[0]?.message || 'Dados inválidos.');
  return r.data;
}

// ---------- peças ----------
const vazio = (v) => (v === '' || v === null ? undefined : v);
const textoAte = (max, mensagem) => z.preprocess((v) => (v == null ? '' : v), z.string({ error: mensagem }).trim().max(max, { error: mensagem }));
const opcional = (esquema) => z.preprocess(vazio, esquema.optional());
const idOpcional = opcional(z.uuid({ error: 'Identificador inválido.' }));
const inteiroEntre = (min, max, mensagem) => z.coerce.number({ error: mensagem }).int({ error: mensagem }).min(min, { error: mensagem }).max(max, { error: mensagem });
const serie = z.preprocess((v) => (v == null ? '' : String(v).trim()), z.string());
const etapa = opcional(z.enum(IDS_ETAPAS, { error: 'Escolha a etapa: Fundamental 2 ou Ensino Médio.' }));
const materia = opcional(z.enum(IDS_MATERIAS, { error: 'Escolha a matéria.' }));
const codigos = z.array(z.string().trim().toUpperCase().max(12, { error: 'Código BNCC inválido.' }), { error: 'Habilidades inválidas.' })
  .max(LIMITES.habilidades, { error: `Escolha no máximo ${LIMITES.habilidades} habilidades da BNCC.` });

// ---------- esquemas ----------
const NOVA_AULA = z.object({
  etapa,
  serie,
  materia,
  habilidades: opcional(codigos),
  assunto: textoAte(LIMITES.assunto, `O assunto deve ter no máximo ${LIMITES.assunto} caracteres.`),
  observacoes: textoAte(LIMITES.observacoes, `As observações devem ter no máximo ${LIMITES.observacoes} caracteres.`),
  nivel: opcional(z.enum(NIVEIS_VALIDOS, { error: 'Nível inválido.' })),
  turma_id: idOpcional,
  sequencia_id: idOpcional,
  bimestre: opcional(inteiroEntre(1, 4, 'Bimestre inválido (1 a 4).')),
  ordem: opcional(inteiroEntre(1, 20, 'Ordem inválida.')),
});

const NOVA_TURMA = z.object({
  nome: textoAte(80, 'O nome da turma deve ter no máximo 80 caracteres.').refine((v) => v.length > 0, { error: 'Dê um nome para a turma.' }),
  etapa,
  serie: z.coerce.number({ error: 'Escolha a série da turma.' }).refine((n) => TODAS_AS_SERIES.includes(n), { error: 'Escolha a série da turma.' }),
  materias: opcional(z.array(z.enum(IDS_MATERIAS, { error: 'Matéria inválida.' })).max(IDS_MATERIAS.length)),
  ano_letivo: opcional(inteiroEntre(2000, 2100, 'Ano letivo inválido.')),
});

const NOVA_SEQUENCIA = z.object({
  turma_id: idOpcional,
  etapa,
  serie: opcional(serie),
  materia,
  bimestre: opcional(inteiroEntre(1, 4, 'Bimestre inválido (1 a 4).')),
  conteudos: textoAte(2000, 'Os conteúdos devem ter no máximo 2000 caracteres.').refine((v) => v.length >= 3, { error: 'Informe os conteúdos do período.' }),
  quantidade: opcional(inteiroEntre(2, 20, 'Quantidade de aulas: de 2 a 20.')),
  abrangencia: opcional(z.enum(['bimestre', 'anual'], { error: 'Escolha bimestre ou ano letivo.' })),
});

const CONSULTA_BNCC = z.object({
  materia: z.preprocess((v) => v || MATERIA_PADRAO, z.enum(IDS_MATERIAS, { error: 'Matéria inválida.' })),
  serie: z.coerce.number({ error: 'Série inválida.' }).refine((n) => TODAS_AS_SERIES.includes(n), { error: 'Série inválida.' }),
  assunto: z.preprocess((v) => (v == null ? '' : v), z.string().trim().max(LIMITES.assunto, { error: `O assunto deve ter no máximo ${LIMITES.assunto} caracteres.` })),
});

// ---------- entradas prontas para as rotas ----------

/** POST aulas: forma (Zod) + catálogo e BNCC (validarEntrada). */
export function validarNovaAula(corpo) {
  const dados = validar(NOVA_AULA, corpo);
  const entrada = validarEntrada(dados);
  return { ...entrada, turma_id: dados.turma_id, sequencia_id: dados.sequencia_id, bimestre: dados.bimestre ?? null, ordem: dados.ordem ?? null };
}

/** POST turmas. As matérias da turma precisam existir na etapa. */
export function validarNovaTurma(corpo) {
  const dados = validar(NOVA_TURMA, corpo);
  const { etapa: e, serie: s } = validarTurmaEMateria({ serie: dados.serie, etapa: dados.etapa });
  const materias = [...new Set(dados.materias || [])];
  for (const m of materias) validarTurmaEMateria({ serie: s, etapa: e, materia: m });
  return { nome: dados.nome, etapa: e, serie: Number(s), materias, ano_letivo: dados.ano_letivo ?? new Date().getFullYear() };
}

/** POST sequencias. Sem série, vale a da turma (ou 1ª série, como antes). */
export function validarNovaSequencia(corpo, turma) {
  const dados = validar(NOVA_SEQUENCIA, corpo);
  const s = dados.serie || (turma ? String(turma.serie) : '1');
  const m = dados.materia || turma?.materias?.[0] || MATERIA_PADRAO;
  const { etapa: e, serie: sv, materia: mv } = validarTurmaEMateria({ serie: s, etapa: dados.etapa || etapaDaSerie(s), materia: m });
  // anual: o ano todo em 4 bimestres (sem bimestre próprio; as aulas saem depois, de cada bimestre)
  if (dados.abrangencia === 'anual') return { turma_id: dados.turma_id, etapa: e, serie: Number(sv), materia: mv, bimestre: null, conteudos: dados.conteudos, quantidade: 8, detalhes: { abrangencia: 'anual' } };
  return { turma_id: dados.turma_id, etapa: e, serie: Number(sv), materia: mv, bimestre: dados.bimestre ?? null, conteudos: dados.conteudos, quantidade: dados.quantidade ?? 8 };
}

/** GET bncc?materia=&serie= */
export const validarConsultaBncc = (query) => validar(CONSULTA_BNCC, query);

// ---------- correção em lote ----------
const esquemaCorrecao = z.object({
  texto: z.string({ error: 'Cole as respostas dos alunos.' }).max(20000, { error: 'Texto grande demais (até 20 mil caracteres).' }),
});

/** Corpo de POST aulas/:id/correcao: o texto colado pelo professor (vazio = apagar a correção). */
export const validarCorrecao = (corpo) => validar(esquemaCorrecao, corpo);
