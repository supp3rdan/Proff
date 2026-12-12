// Catálogo do Proff: etapas, séries e matérias (componentes curriculares da BNCC).
// Roda no navegador e no servidor. As habilidades da BNCC ficam em bncc.js (só servidor
// e testes carregam o arquivo grande; o navegador pede a lista filtrada em GET /v1/bncc).
//
// Séries: 6 a 9 = anos finais do Ensino Fundamental; 1 a 3 = séries do Ensino Médio.
// Os números não se repetem entre as etapas, então a série sozinha já diz a etapa.

export const ETAPAS = [
  { id: 'fundamental', nome: 'Ensino Fundamental (anos finais)', curto: 'Fundamental 2', series: [6, 7, 8, 9] },
  { id: 'medio', nome: 'Ensino Médio', curto: 'Ensino Médio', series: [1, 2, 3] },
];
export const IDS_ETAPAS = ETAPAS.map((e) => e.id);
export const TODAS_AS_SERIES = ETAPAS.flatMap((e) => e.series);

export const etapaPorId = (id) => ETAPAS.find((e) => e.id === id) || null;

/** Etapa de uma série (6–9: fundamental; 1–3: médio). null se a série não existe no Proff. */
export function etapaDaSerie(serie) {
  const n = Number(serie);
  return ETAPAS.find((e) => e.series.includes(n))?.id || null;
}

/** "7º ano" / "1ª série"; com longo: "7º ano do Ensino Fundamental" / "1ª série do Ensino Médio". */
/** Aula de Matemática? (matéria ausente = aula antiga, que era de Matemática). Só ela leva o símbolo π na capa. */
export const ehMatematica = (materia) => !materia || materia === MATERIA_PADRAO;

/** Texto da capa dos slides: "HISTÓRIA · 7º ANO DO ENSINO FUNDAMENTAL" (matéria e série reais). */
export const rotuloDaCapa = ({ materia, serie }) => `${nomeMateria(materia || MATERIA_PADRAO, etapaDaSerie(serie))} · ${rotuloSerie(serie, { longo: true })}`.toUpperCase();

export function rotuloSerie(serie, { longo = false } = {}) {
  const n = Number(serie);
  const etapa = etapaDaSerie(n);
  if (!etapa) return `${serie}º ano`;
  const curto = etapa === 'medio' ? `${n}ª série` : `${n}º ano`;
  if (!longo) return curto;
  return `${curto} do ${etapa === 'medio' ? 'Ensino Médio' : 'Ensino Fundamental'}`;
}

// Áreas do conhecimento, com o nome oficial em cada etapa
export const AREAS = {
  matematica: { fundamental: 'Matemática', medio: 'Matemática e suas Tecnologias' },
  linguagens: { fundamental: 'Linguagens', medio: 'Linguagens e suas Tecnologias' },
  natureza: { fundamental: 'Ciências da Natureza', medio: 'Ciências da Natureza e suas Tecnologias' },
  humanas: { fundamental: 'Ciências Humanas', medio: 'Ciências Humanas e Sociais Aplicadas' },
};

export const PARTES = ['plano', 'slides', 'prova', 'interativa'];

/**
 * Matérias do Proff.
 * - componentes: prefixos dos códigos da BNCC em cada etapa (ex.: EF07HI01 → HI; EM13CHS101 → CHS).
 *   No Ensino Médio, várias matérias dividem as habilidades da área (Física, Química e Biologia → CNT).
 * - perfil: modelo de IA preferido ('matematica' = modelo de raciocínio, para contas).
 * - exatas: usa fórmulas em LaTeX.
 * - partes: o que já pode ser gerado. Uma parte só é liberada quando a matéria tem prompt e
 *   validação próprios para ela (nada de usar o fluxo de Matemática em outra matéria).
 */
export const MATERIAS = [
  { id: 'lingua_portuguesa', nome: 'Língua Portuguesa', nomes: { medio: 'Língua Portuguesa e Literatura' }, etapas: ['fundamental', 'medio'], area: 'linguagens', componentes: { fundamental: ['LP'], medio: ['LP', 'LGG'] }, perfil: 'texto', partes: PARTES },
  { id: 'redacao', nome: 'Redação', etapas: ['medio'], area: 'linguagens', componentes: { medio: ['LP', 'LGG'] }, perfil: 'texto', partes: PARTES, dica: 'Módulo de Língua Portuguesa com a rubrica do ENEM.' },
  { id: 'matematica', nome: 'Matemática', etapas: ['fundamental', 'medio'], area: 'matematica', componentes: { fundamental: ['MA'], medio: ['MAT'] }, perfil: 'matematica', exatas: true, partes: PARTES },
  { id: 'ciencias', nome: 'Ciências', etapas: ['fundamental'], area: 'natureza', componentes: { fundamental: ['CI'] }, perfil: 'texto', exatas: true, partes: PARTES },
  { id: 'fisica', nome: 'Física', etapas: ['medio'], area: 'natureza', componentes: { medio: ['CNT'] }, perfil: 'matematica', exatas: true, partes: PARTES },
  { id: 'quimica', nome: 'Química', etapas: ['medio'], area: 'natureza', componentes: { medio: ['CNT'] }, perfil: 'matematica', exatas: true, partes: PARTES },
  { id: 'biologia', nome: 'Biologia', etapas: ['medio'], area: 'natureza', componentes: { medio: ['CNT'] }, perfil: 'texto', partes: PARTES },
  { id: 'historia', nome: 'História', etapas: ['fundamental', 'medio'], area: 'humanas', componentes: { fundamental: ['HI'], medio: ['CHS'] }, perfil: 'texto', partes: PARTES },
  { id: 'geografia', nome: 'Geografia', etapas: ['fundamental', 'medio'], area: 'humanas', componentes: { fundamental: ['GE'], medio: ['CHS'] }, perfil: 'texto', partes: PARTES },
  { id: 'filosofia', nome: 'Filosofia', etapas: ['medio'], area: 'humanas', componentes: { medio: ['CHS'] }, perfil: 'texto', partes: PARTES },
  { id: 'sociologia', nome: 'Sociologia', etapas: ['medio'], area: 'humanas', componentes: { medio: ['CHS'] }, perfil: 'texto', partes: PARTES },
  { id: 'lingua_inglesa', nome: 'Língua Inglesa', etapas: ['fundamental', 'medio'], area: 'linguagens', componentes: { fundamental: ['LI'], medio: ['LGG'] }, perfil: 'texto', partes: PARTES },
  { id: 'arte', nome: 'Arte', etapas: ['fundamental', 'medio'], area: 'linguagens', componentes: { fundamental: ['AR'], medio: ['LGG'] }, perfil: 'texto', partes: PARTES },
  { id: 'educacao_fisica', nome: 'Educação Física', etapas: ['fundamental', 'medio'], area: 'linguagens', componentes: { fundamental: ['EF'], medio: ['LGG'] }, perfil: 'texto', partes: PARTES },
];
export const IDS_MATERIAS = MATERIAS.map((m) => m.id);
export const MATERIA_PADRAO = 'matematica';

// ordem de exibição em cada etapa (a ordem usada pelas escolas)
const ORDEM = {
  fundamental: ['lingua_portuguesa', 'matematica', 'ciencias', 'historia', 'geografia', 'lingua_inglesa', 'arte', 'educacao_fisica'],
  medio: ['lingua_portuguesa', 'redacao', 'matematica', 'fisica', 'quimica', 'biologia', 'historia', 'geografia', 'filosofia', 'sociologia', 'lingua_inglesa', 'arte', 'educacao_fisica'],
};

export const materiaPorId = (id) => MATERIAS.find((m) => m.id === id) || null;

/** Matérias oferecidas numa etapa, na ordem das escolas. */
export const materiasDaEtapa = (etapa) => (ORDEM[etapa] || []).map(materiaPorId);

/** Nome da matéria na etapa (no Ensino Médio, "Língua Portuguesa e Literatura"). */
export function nomeMateria(id, etapa) {
  const m = materiaPorId(id);
  if (!m) return 'Matemática';
  return (etapa && m.nomes?.[etapa]) || m.nome;
}

export const materiaNaEtapa = (id, etapa) => Boolean(materiaPorId(id)?.etapas.includes(etapa));

/** Nome oficial da área do conhecimento da matéria naquela etapa. */
export const areaDaMateria = (id, etapa) => AREAS[materiaPorId(id)?.area || 'matematica']?.[etapa || 'medio'] || '';

/** A parte (plano, slides, prova, interativa) já pode ser gerada para a matéria? */
export const parteDisponivel = (id, parte) => Boolean(materiaPorId(id || MATERIA_PADRAO)?.partes.includes(parte));

/** Partes que ainda não podem ser geradas para a matéria. */
export const partesEmPreparo = (id) => PARTES.filter((p) => !parteDisponivel(id, p));

/** "7º ano · História" — rótulo curto usado em cartões e listas. */
export const rotuloTurma = ({ serie, materia }) => `${rotuloSerie(serie)} · ${nomeMateria(materia || MATERIA_PADRAO, etapaDaSerie(serie))}`;
