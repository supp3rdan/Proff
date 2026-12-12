// Consulta às habilidades da BNCC (texto oficial em bncc-dados.js).
// Usado pelo servidor (prompts, validação e GET /v1/bncc) e pelos testes.
// O navegador não importa este módulo: pede a lista já filtrada à API.

import { HABILIDADES, COMPETENCIAS_ESPECIFICAS_EM, FONTE_BNCC } from './bncc-dados.js?v=__VERSAO__';
import { materiaPorId, etapaDaSerie, MATERIA_PADRAO } from './catalogo.js?v=__VERSAO__';

export { FONTE_BNCC, COMPETENCIAS_ESPECIFICAS_EM };

// Resumos curtos (escritos para o Proff) das habilidades de Matemática do Ensino Médio.
// As demais habilidades usam um trecho do texto oficial.
const RESUMOS = {
  EM13MAT101: 'Interpretar criticamente situações econômicas, sociais e científicas que envolvem variação de grandezas, com gráficos e taxas',
  EM13MAT102: 'Analisar tabelas, gráficos e pesquisas estatísticas divulgadas na mídia, identificando inadequações',
  EM13MAT103: 'Interpretar textos científicos e da mídia que usam unidades de medida e suas conversões',
  EM13MAT104: 'Interpretar índices socioeconômicos (como IDH e inflação) e como são calculados',
  EM13MAT105: 'Usar transformações isométricas e homotéticas para construir figuras e analisar produções naturais e humanas',
  EM13MAT106: 'Tomar decisões no cotidiano considerando riscos probabilísticos',
  EM13MAT201: 'Propor ações comunitárias que envolvam medições de perímetro, área, volume, capacidade ou massa',
  EM13MAT202: 'Planejar e executar pesquisa amostral e comunicar os resultados com gráficos e interpretações',
  EM13MAT203: 'Aplicar conceitos matemáticos em aplicativos e planilhas, como controle de orçamento e simuladores',
  EM13MAT301: 'Resolver e elaborar problemas com sistemas de equações lineares, por métodos algébricos ou gráficos',
  EM13MAT302: 'Construir modelos com funções polinomiais de 1º e 2º graus para resolver problemas',
  EM13MAT303: 'Interpretar e comparar juros simples e compostos, relacionando crescimento linear e exponencial',
  EM13MAT304: 'Resolver problemas com funções exponenciais, como em matemática financeira',
  EM13MAT305: 'Resolver problemas com funções logarítmicas, como abalos sísmicos, pH e radioatividade',
  EM13MAT306: 'Modelar fenômenos periódicos com as funções seno e cosseno',
  EM13MAT307: 'Calcular áreas de superfícies por reconfiguração ou aproximação e deduzir fórmulas',
  EM13MAT308: 'Aplicar relações métricas, leis do seno e do cosseno, congruência e semelhança de triângulos',
  EM13MAT309: 'Calcular áreas totais e volumes de prismas, pirâmides e corpos redondos em situações reais',
  EM13MAT310: 'Resolver problemas de contagem com agrupamentos ordenáveis ou não (princípios aditivo e multiplicativo)',
  EM13MAT311: 'Identificar espaços amostrais e contar possibilidades para calcular probabilidades',
  EM13MAT312: 'Calcular probabilidades de eventos em experimentos aleatórios sucessivos',
  EM13MAT313: 'Usar notação científica e algarismos significativos, reconhecendo a imprecisão das medidas',
  EM13MAT314: 'Resolver problemas com grandezas determinadas por razão ou produto de outras (velocidade, densidade)',
  EM13MAT315: 'Investigar e registrar algoritmos por meio de fluxogramas',
  EM13MAT316: 'Calcular e interpretar medidas de tendência central e de dispersão',
  EM13MAT401: 'Converter representações de funções polinomiais de 1º grau para o plano cartesiano',
  EM13MAT402: 'Converter representações de funções polinomiais de 2º grau para o plano cartesiano',
  EM13MAT403: 'Relacionar representações de funções exponenciais e logarítmicas em tabelas e no plano cartesiano',
  EM13MAT404: 'Analisar funções definidas por mais de uma sentença (como tarifas e imposto de renda)',
  EM13MAT405: 'Utilizar conceitos iniciais de linguagem de programação para implementar algoritmos',
  EM13MAT406: 'Construir tabelas e gráficos de frequência a partir de dados de pesquisas',
  EM13MAT407: 'Comparar conjuntos de dados com histogramas, box-plot, ramo-e-folhas e outros gráficos',
  EM13MAT501: 'Investigar números em tabelas no plano cartesiano e generalizar como função polinomial de 1º grau',
  EM13MAT502: 'Investigar números em tabelas no plano cartesiano e generalizar como função polinomial de 2º grau (y = ax²)',
  EM13MAT503: 'Investigar pontos de máximo e mínimo de funções quadráticas em contextos diversos',
  EM13MAT504: 'Investigar volumes de prismas, pirâmides, cilindros e cones, incluindo o princípio de Cavalieri',
  EM13MAT505: 'Resolver problemas de ladrilhamento do plano e conjecturar sobre os polígonos que ladrilham',
  EM13MAT506: 'Representar graficamente a variação de área e perímetro de polígonos regulares',
  EM13MAT507: 'Associar progressões aritméticas a funções afins de domínio discreto',
  EM13MAT508: 'Associar progressões geométricas a funções exponenciais de domínio discreto',
  EM13MAT509: 'Investigar deformações de ângulos e áreas em projeções cartográficas',
  EM13MAT510: 'Investigar dados de duas variáveis e, quando adequado, ajustar uma reta',
  EM13MAT511: 'Reconhecer espaços amostrais discretos ou não e eventos equiprováveis ou não',
};

export const CODIGO_BNCC = /^E(F(0[6-9]|67|69|89)[A-Z]{2}\d{2}|M13[A-Z]{2,3}\d{2,3})$/;

/**
 * O que o próprio código diz: etapa, anos, componente e competência específica.
 * EF67LP01 → anos 6 e 7, Língua Portuguesa; EM13CHS101 → Ensino Médio, CHS, competência 1.
 */
export function infoDoCodigo(codigo) {
  const ef = /^EF(\d)(\d)([A-Z]{2})(\d{2})$/.exec(codigo);
  if (ef) {
    const [a, b] = [Number(ef[1]), Number(ef[2])];
    const anos = a === 0 ? [b] : Array.from({ length: b - a + 1 }, (_, i) => a + i);
    return { etapa: 'fundamental', anos, componente: ef[3], competencia: null };
  }
  const em = /^EM13([A-Z]{2,3})(\d{2,3})$/.exec(codigo);
  if (em) {
    // no Ensino Médio, códigos de 3 dígitos começam pela competência específica (EM13MAT302 → 3)
    return { etapa: 'medio', anos: [1, 2, 3], componente: em[1], competencia: em[2].length === 3 ? Number(em[2][0]) : null };
  }
  return null;
}

/** Todas as habilidades: { codigo, texto (oficial), resumo, etapa, anos, componente, competencia }. */
export const BNCC = HABILIDADES.map(([codigo, texto]) => ({ codigo, texto, resumo: RESUMOS[codigo] || null, ...infoDoCodigo(codigo) }));
const POR_CODIGO = new Map(BNCC.map((h) => [h.codigo, h]));

export const habilidadePorCodigo = (codigo) => POR_CODIGO.get(String(codigo || '').toUpperCase()) || null;

/** Trecho curto (resumo próprio ou começo do texto oficial), para listas e prompts. */
export function textoCurto(h, max = 170) {
  const base = h.resumo || h.texto || '';
  if (base.length <= max) return base;
  const corte = base.slice(0, max);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(' '), max - 20)).replace(/[,;:(–-]+$/, '')}…`;
}

/**
 * Habilidades oficiais da matéria na série, na ordem: componente principal primeiro
 * (em Língua Portuguesa do Médio, LP antes de LGG) e, dentro dele, pela ordem do código.
 */
export function habilidadesDe({ materia = MATERIA_PADRAO, serie }) {
  const etapa = etapaDaSerie(serie);
  const componentes = materiaPorId(materia)?.componentes?.[etapa];
  if (!componentes) return [];
  const n = Number(serie);
  return componentes.flatMap((c) => BNCC.filter((h) => h.etapa === etapa && h.componente === c && h.anos.includes(n)));
}

// ---------- relevância (para mandar à IA só as habilidades que combinam com o assunto) ----------
const PALAVRAS_VAZIAS = new Set('para pelos pelas como entre sobre suas seus essa esse esta este isso desde quando onde mais menos muito outras outros forma formas modo base meio cada todo toda todos todas qual quais seja sejam ainda também apenas assim aula aulas tema assunto'.split(' '));

const radicais = (texto) => new Set(String(texto || '')
  .toLowerCase()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .split(/[^a-z0-9]+/)
  .filter((p) => p.length >= 4 && !PALAVRAS_VAZIAS.has(p))
  .map((p) => p.slice(0, 5)));

/**
 * As `n` habilidades da lista que mais combinam com o texto (assunto, conteúdos).
 * Mantém a ordem original entre as escolhidas. Sem nenhuma palavra em comum, devolve as primeiras.
 */
export function relevantes(lista, texto, n = 20) {
  if (lista.length <= n) return lista;
  const alvo = radicais(texto);
  const pontuadas = lista.map((h, i) => {
    let pontos = 0;
    for (const r of radicais(h.texto)) if (alvo.has(r)) pontos++;
    return { h, i, pontos };
  });
  return pontuadas
    .sort((a, b) => b.pontos - a.pontos || a.i - b.i)
    .slice(0, n)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.h);
}

// ---------------------------------------------------------------------------
// Assunto x BNCC da série (aviso não bloqueante na nova aula)
// ---------------------------------------------------------------------------
// Radical de 4 letras (mais tolerante que o de `relevantes`): "função" (func) casa com "funções" (func).
const VAZIAS_DO_ASSUNTO = new Set([...PALAVRAS_VAZIAS, 'estudo', 'introducao', 'nocao', 'nocoes', 'conceito', 'conceitos', 'parte', 'partes', 'tipos', 'revisao', 'pratica', 'atividade']);
const radicaisCurtos = (texto) => new Set(String(texto || '')
  .toLowerCase()
  .normalize('NFD').replace(/\p{M}/gu, '')
  .split(/[^a-z0-9]+/)
  .filter((p) => p.length >= 4 && !VAZIAS_DO_ASSUNTO.has(p))
  .map((p) => p.slice(0, 4)));

/**
 * Quanto o assunto combina com a BNCC da matéria na série: { pontos, codigos } (pontos = mais palavras em comum
 * com uma habilidade; codigos = até 3 habilidades com mais pontos). Assunto sem palavra útil: pontos null.
 */
export function relacaoDoAssunto(lista, assunto) {
  const alvo = radicaisCurtos(assunto);
  if (!alvo.size) return { pontos: null, codigos: [] };
  const pontuadas = lista.map((h) => {
    let pontos = 0;
    for (const r of radicaisCurtos(h.texto)) if (alvo.has(r)) pontos++;
    return { codigo: h.codigo, pontos };
  }).filter((x) => x.pontos > 0).sort((a, b) => b.pontos - a.pontos);
  return { pontos: pontuadas[0]?.pontos || 0, codigos: pontuadas.slice(0, 3).map((x) => x.codigo) };
}

/**
 * Avisar que o assunto não aparece na BNCC da série? Só no Fundamental 2, onde as habilidades são por série e citam o
 * conteúdo. No Ensino Médio a BNCC é por área e genérica ("Barroco", "Hidrostática" não aparecem com essas palavras:
 * 24% dos assuntos sugeridos dariam alarme falso) e em Língua Inglesa o assunto costuma vir em inglês.
 */
export function avisarAssuntoForaDaSerie({ etapa, materia, relacao }) {
  return etapa === 'fundamental' && materia !== 'lingua_inglesa' && relacao?.pontos === 0;
}

/** Texto oficial da competência específica (só as áreas do Ensino Médio têm numeração nos códigos). */
export const competenciaEspecifica = (componente, numero) => COMPETENCIAS_ESPECIFICAS_EM[componente]?.[numero] || null;
