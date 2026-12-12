// Validadores determinísticos (sem IA) por matéria. Rodam no servidor e nos testes, sem DOM e sem node:*.
//
// - Todas as matérias que não são Matemática: estrutura das questões e marcas [CONFERIR].
// - Ciências: comparação de grandezas com unidades (36 km/h = 10 m/s), resposta numérica sem
//   unidade e aviso de segurança em experimentos com risco.
// - Língua Portuguesa: a questão que cita "o texto" precisa trazer o texto no enunciado.
//
// Um alerta marca a questão como "revisar" na tela do gabarito, junto com a resposta do 2º modelo.

import { MATERIA_PADRAO, materiaPorId } from './catalogo.js?v=__VERSAO__';

const semAcento = (t) => String(t).normalize('NFD').replace(/\p{M}/gu, '');

// ---------------------------------------------------------------------------
// Grandezas e unidades
// ---------------------------------------------------------------------------

// dimensões: expoentes de [m, kg, s, A, mol, K, °C]; fator para a unidade do SI (°C só compara com °C)
const D = (m = 0, kg = 0, s = 0, A = 0, mol = 0, K = 0, C = 0) => [m, kg, s, A, mol, K, C];
const somar = (a, b, k = 1) => a.map((x, i) => x + k * b[i]);

const UNIDADES = {
  m: [1, D(1)], km: [1e3, D(1)], cm: [1e-2, D(1)], mm: [1e-3, D(1)],
  kg: [1, D(0, 1)], g: [1e-3, D(0, 1)], mg: [1e-6, D(0, 1)], t: [1e3, D(0, 1)],
  s: [1, D(0, 0, 1)], ms: [1e-3, D(0, 0, 1)], min: [60, D(0, 0, 1)], h: [3600, D(0, 0, 1)],
  n: [1, D(1, 1, -2)], kn: [1e3, D(1, 1, -2)],
  j: [1, D(2, 1, -2)], kj: [1e3, D(2, 1, -2)], cal: [4.184, D(2, 1, -2)], kcal: [4184, D(2, 1, -2)],
  w: [1, D(2, 1, -3)], kw: [1e3, D(2, 1, -3)],
  pa: [1, D(-1, 1, -2)], kpa: [1e3, D(-1, 1, -2)], atm: [101325, D(-1, 1, -2)],
  l: [1e-3, D(3)], ml: [1e-6, D(3)],
  a: [1, D(0, 0, 0, 1)], ma: [1e-3, D(0, 0, 0, 1)],
  v: [1, D(2, 1, -3, -1)], hz: [1, D(0, 0, -1)],
  mol: [1, D(0, 0, 0, 0, 1)],
  k: [1, D(0, 0, 0, 0, 0, 1)], 'º c': [1, D(0, 0, 0, 0, 0, 0, 1)], 'ºc': [1, D(0, 0, 0, 0, 0, 0, 1)], '°c': [1, D(0, 0, 0, 0, 0, 0, 1)],
};

// nomes por extenso mais comuns (a IA escreve "metros por segundo" com frequência)
const POR_EXTENSO = [
  ['quilometros', 'km'], ['quilometro', 'km'], ['centimetros', 'cm'], ['centimetro', 'cm'], ['milimetros', 'mm'], ['milimetro', 'mm'],
  ['metros', 'm'], ['metro', 'm'], ['quilogramas', 'kg'], ['quilograma', 'kg'], ['gramas', 'g'], ['grama', 'g'],
  ['segundos', 's'], ['segundo', 's'], ['minutos', 'min'], ['minuto', 'min'], ['horas', 'h'], ['hora', 'h'],
  ['newtons', 'n'], ['newton', 'n'], ['joules', 'j'], ['joule', 'j'], ['watts', 'w'], ['watt', 'w'], ['pascals', 'pa'], ['pascal', 'pa'],
  ['litros', 'l'], ['litro', 'l'], ['mililitros', 'ml'], ['mililitro', 'ml'], ['graus celsius', 'ºc'], ['grau celsius', 'ºc'], ['kelvin', 'k'],
];

/** "36" | "1.200,5" | "0,25" | "3,0e8" → número (ou null). */
function lerNumero(t) {
  let s = String(t).replace(/\s/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else s = s.replace(',', '.');
  if (!/^-?\d+(\.\d+)?(e-?\d+)?$/i.test(s)) return null;
  return Number(s);
}

/** Lê uma unidade composta ("m/s2", "kg·m/s^2", "km por hora") → { fator, dim } ou null. */
export function lerUnidade(texto) {
  let t = semAcento(String(texto)).toLowerCase().trim().replace(/[.;]+$/, '');
  if (!t) return { fator: 1, dim: D() };
  for (const [nome, simbolo] of POR_EXTENSO) t = t.replace(new RegExp(`\\b${nome}\\b`, 'g'), simbolo);
  t = t.replace(/\bpor\b/g, '/').replace(/²/g, '2').replace(/³/g, '3').replace(/\^/g, '').replace(/[·*.]/g, ' ').replace(/\s*\/\s*/g, '/');
  t = t.replace(/\bº\s*c\b|°\s*c\b|\bgraus?\s*c\b/g, 'ºc');
  const [cima, ...baixo] = t.split('/');
  let fator = 1;
  let dim = D();
  const aplicar = (parte, sinal) => {
    for (const ficha of parte.split(/\s+/).filter(Boolean)) {
      const m = ficha.match(/^(º?°?[a-z]+)(-?\d)?$/);
      if (!m || !UNIDADES[m[1]]) return false;
      const exp = (m[2] ? Number(m[2]) : 1) * sinal;
      fator *= UNIDADES[m[1]][0] ** exp;
      dim = somar(dim, UNIDADES[m[1]][1], exp);
    }
    return true;
  };
  if (!aplicar(cima, 1)) return null;
  for (const b of baixo) if (!aplicar(b, -1)) return null;
  return { fator, dim };
}

/** Separa o primeiro número do resto (a unidade). */
function numeroEUnidade(texto) {
  const limpo = String(texto).replace(/\$/g, '').replace(/\\(text|mathrm)\{([^}]*)\}/g, '$2').replace(/\\[,;: ]/g, ' ').replace(/\{,\}/g, ',').trim();
  const m = limpo.match(/^(?:[^\d\-−]*?=\s*)?([-−]?\s*\d[\d.,]*(?:e-?\d+)?)\s*(.*)$/i);
  if (!m) return null;
  const valor = lerNumero(m[1].replace('−', '-'));
  if (valor == null) return null;
  return { valor, unidade: m[2].replace(/\.$/, '') };
}

/**
 * Compara duas respostas com grandeza e unidade. true/false quando dá para decidir; null quando não
 * (texto livre, unidade desconhecida, número de um lado e grandeza do outro): aí a IA compara.
 */
export function compararGrandezas(a, b) {
  const x = numeroEUnidade(a);
  const y = numeroEUnidade(b);
  if (!x || !y) return null;
  const ux = lerUnidade(x.unidade);
  const uy = lerUnidade(y.unidade);
  if (!ux || !uy) return null;
  const semX = ux.dim.every((e) => e === 0);
  const semY = uy.dim.every((e) => e === 0);
  if (semX !== semY) return null; // "12" contra "12 m": deixa para a IA decidir
  if (ux.dim.join() !== uy.dim.join()) return false;
  const va = x.valor * ux.fator;
  const vb = y.valor * uy.fator;
  return Math.abs(va - vb) <= 1e-6 * Math.max(Math.abs(va), Math.abs(vb), 1e-12);
}

const GRANDEZAS = /\b(massa|velocidade|volume|densidade|temperatura|tempo|dist[aâ]ncia|for[cç]a|energia|pot[eê]ncia|press[aã]o|comprimento|altura|peso|corrente|tens[aã]o|aceleração|acelera[cç][aã]o|calor)\b/i;

/** Alertas de unidade: pergunta por uma grandeza, mas a resposta numérica veio sem unidade. */
export function alertaDeUnidade(q) {
  if (q.tipo === 'multipla') return null;
  const resposta = numeroEUnidade(q.resposta);
  if (!resposta || resposta.unidade) return null;
  const enunciado = semAcento(q.enunciado);
  if (/\b(quantos|quantas|quanto vale o numero)\b/i.test(enunciado) && !GRANDEZAS.test(enunciado)) return null;
  return GRANDEZAS.test(enunciado) ? 'A resposta numérica está sem unidade de medida.' : null;
}

// ---------------------------------------------------------------------------
// Segurança de experimentos
// ---------------------------------------------------------------------------

const RISCOS = [
  [/\b(fogo|chama|vela acesa|f[oó]sforo|isqueiro|queimar|aquecer|ferver|fervente|fervendo|fog[aã]o|[aá]gua quente|[oó]leo quente)\b/i, 'calor ou fogo: o professor faz a parte com chama ou líquido quente; os alunos só observam a distância'],
  [/\b(estilete|faca|tesoura|l[aâ]mina|agulha|prego|vidro quebrado|serra)\b/i, 'objeto cortante: o professor corta; os alunos não manuseiam'],
  [/\b([aá]cido|soda c[aá]ustica|hidr[oó]xido|alvejante|[aá]gua sanit[aá]ria|cloro|amon[ií]aco|solvente|[aá]lcool|acetona|removedor)\b/i, 'produto químico: use luvas e óculos, em local ventilado, e nunca misture produtos de limpeza'],
  [/\b(tomada|corrente el[eé]trica|fio descascado|choque|bateria de carro)\b/i, 'eletricidade: use apenas pilhas; nunca ligue nada na tomada'],
  [/\b(ima de neodimio|im[aã] de neod[ií]mio|laser|ponteiro laser)\b/i, 'material que exige cuidado: manuseio apenas pelo professor'],
];
const PALAVRAS_DE_SEGURANCA = /\b(cuidado|aten[cç][aã]o|seguran[cç]a|risco|supervis|luva|[oó]culos|prote[cç][aã]o|professor (faz|realiza|manipula|corta|acende)|ventilad)/i;

/** Avisos de risco do texto de um experimento (lista vazia se não há risco). */
export function riscosDoTexto(texto) {
  const t = String(texto || '');
  return RISCOS.filter(([re]) => re.test(t)).map(([, aviso]) => aviso);
}

const textoDoSlide = (s) => [s.titulo, ...(s.topicos || []), s.enunciado, ...(s.passos || []), s.resposta].filter(Boolean).join(' ');

/** Slides de experimento com risco ganham o aviso de segurança, se a IA esqueceu dele. Devolve os slides ajustados. */
export function garantirSegurancaNosSlides(slides) {
  return slides.map((s) => {
    const texto = textoDoSlide(s);
    const riscos = riscosDoTexto(texto);
    if (!riscos.length || PALAVRAS_DE_SEGURANCA.test(texto)) return s;
    const aviso = `⚠ Segurança: ${riscos.join('; ')}.`;
    if (s.tipo === 'exemplo') return { ...s, passos: [aviso, ...(s.passos || [])] };
    return { ...s, destaque: aviso, topicos: (s.topicos || []).slice(0, 3) };
  });
}

/** Etapa de experimento do plano com risco e sem aviso: acrescenta o aviso à descrição da etapa. */
export function garantirSegurancaNoPlano(plano) {
  if (!Array.isArray(plano?.etapas)) return plano;
  const etapas = plano.etapas.map((e) => {
    const texto = `${e.nome} ${e.descricao}`;
    const riscos = /experiment|demonstra|pr[aá]tica/i.test(e.nome) ? riscosDoTexto(texto) : [];
    if (!riscos.length || PALAVRAS_DE_SEGURANCA.test(e.descricao || '')) return e;
    return { ...e, descricao: `${e.descricao} ⚠ Segurança: ${riscos.join('; ')}.` };
  });
  return { ...plano, etapas };
}

// ---------------------------------------------------------------------------
// Datas, séculos e dados (História, Geografia, Arte...)
// ---------------------------------------------------------------------------

const ANO_ATUAL = 2026;
const ROMANOS = { I: 1, V: 5, X: 10, L: 50, C: 100 };
function deRomano(r) {
  let total = 0;
  for (let i = 0; i < r.length; i++) {
    const v = ROMANOS[r[i]];
    total += v < (ROMANOS[r[i + 1]] || 0) ? -v : v;
  }
  return total;
}

/** Problemas de datas num texto: ano no futuro e ano fora do século citado na mesma frase. */
/**
 * Tira citações bibliográficas "(Autor ou instituição, Título, 2020)": o ano é da publicação, não do fato.
 * Era o falso positivo "o ano 2020 não combina com o século" numa fonte como "Atlas Histórico, 2020".
 */
export const semCitacoes = (texto) => String(texto || '').replace(/\([^()]*,\s*(?:1[5-9]|20)\d{2}[a-z]?\)/gi, ' ');

export function problemasDeDatas(texto) {
  const problemas = [];
  for (const frase of semCitacoes(texto).split(/(?<=[.;!?])\s+|\n/)) {
    if (/\ba\.\s?C\.|\bantes de cristo\b/i.test(frase)) continue;
    const anos = [...frase.matchAll(/\b(1\d{3}|2\d{3})\b/g)].map((m) => Number(m[1]));
    for (const ano of anos) if (ano > ANO_ATUAL && !/\b(proje[cç][aã]o|previs|at[eé]|meta|2030|agenda)\b/i.test(frase)) problemas.push(`O ano ${ano} está no futuro.`);
    const seculos = [...frase.matchAll(/s[eé]culos?\s+([IVXLC]+)\b/g)].map((m) => deRomano(m[1])).filter((n) => n > 0 && n < 30);
    if (seculos.length === 1 && anos.length) {
      const [n] = seculos;
      for (const ano of anos) if (ano <= ANO_ATUAL && (ano < (n - 1) * 100 || ano > n * 100)) problemas.push(`O ano ${ano} não combina com o século citado em "${frase.trim().slice(0, 40)}…".`);
    }
  }
  return [...new Set(problemas)];
}

const DADO_NUMERICO = /\d[\d.,]*\s*(milh[õo]es|milh[ãa]o|bilh[õo]es|mil habitantes|habitantes|%|por cento|km²|km2)/i;
const TEM_FONTE = /\b(ibge|inpe|onu|fonte|segundo|censo|pnad|embrapa|\b(19|20)\d{2}\b)/i;
/** Dado estatístico sem fonte nem ano. */
export const dadoSemFonte = (texto) => DADO_NUMERICO.test(texto) && !TEM_FONTE.test(texto);

const PALAVRAS_EN = new Set(['the', 'is', 'are', 'am', 'an', 'and', 'in', 'on', 'at', 'to', 'of', 'he', 'she', 'it', 'they', 'we', 'you', 'i', 'my', 'his', 'her', 'every', 'does', 'do', 'not', 'what', 'where', 'when', 'who', 'with', 'for', 'from', 'she', 'has', 'have', 'like', 'likes', 'goes', 'go', 'wakes', 'up', 'day']);
/** Quantidade de palavras comuns do inglês no texto (heurística para "tem texto em inglês?"). */
export const palavrasEmIngles = (texto) => String(texto).toLowerCase().match(/[a-z']+/g)?.filter((w) => PALAVRAS_EN.has(w)).length || 0;

/** Datas fora do lugar nos slides: marca a observação do professor (a IA não é consultada). */
export function marcarDatasNosSlides(slides) {
  return slides.map((s) => {
    const problemas = problemasDeDatas(textoDoSlide(s));
    return problemas.length ? { ...s, notas: `${s.notas ? `${s.notas} ` : ''}⚠ Confira as datas deste slide: ${problemas.join(' ')}` } : s;
  });
}

// ---------------------------------------------------------------------------
// Anacronismos e revisão factual dos slides
// ---------------------------------------------------------------------------

/** Aula sobre período anterior à industrialização (até o século XVIII)? */
const PERIODO_PRE_INDUSTRIAL = /feudal|medieva|idade m[eé]dia|antiguidade|renascimento|mercantilis|absolutis|grandes navega|colonial|col[oô]nia|escravid[aã]o colonial|s[eé]culos?\s+(?:I{1,3}|IV|V|VI{1,3}|IX|X{1,2}|XI{1,3}|XIV|XV|XVI{1,2}|XVIII)\b/i;
// termos de instituições e práticas posteriores (século XIX em diante)
const TERMOS_MODERNOS = [
  ['mercado de ações', /mercados? de a[cç][oõ]es/i], ['bolsa de valores', /bolsas? de valores/i], ['investidores', /investidor(?:es)?\b/i],
  ['acionistas', /acionistas?/i], ['produção industrial', /produ[cç][aã]o industrial/i], ['industrialização', /industrializa[cç][aã]o/i],
  ['internet', /\binternet\b/i], ['globalização', /globaliza[cç][aã]o/i], ['multinacionais', /multinaciona/i], ['PIB', /\bPIB\b/],
];

/**
 * Termos modernos num texto sobre período pré-industrial (lista curta e conservadora: só aponta, não corrige).
 * Se o próprio texto marca a comparação com o presente ("hoje", "atualmente", "séculos depois"), não aponta.
 */
export function anacronismosPossiveis(texto, contexto = '') {
  const t = String(texto || '');
  if (!PERIODO_PRE_INDUSTRIAL.test(`${contexto} ${t}`)) return [];
  return TERMOS_MODERNOS.filter(([, re]) => {
    const m = t.match(re);
    if (!m) return false;
    const perto = t.slice(Math.max(0, m.index - 80), m.index + 80);
    return !/\b(hoje|atualmente|nos dias de hoje|s[eé]culos depois|mais tarde|futur|contempor[aâ]ne|revolu[cç][aã]o industrial)/i.test(perto);
  }).map(([termo]) => termo);
}

/** Texto de um slide (título, tópicos, destaque, enunciado, passos, resposta) para revisão. */
export const textoParaRevisao = (s) => [s.titulo, ...(s.topicos || []), s.destaque, s.enunciado, ...(s.passos || []), s.resposta].filter(Boolean).join(' · ');

/**
 * Confere e limpa os achados da revisão factual da IA: slide existente (numeração do 1), textos curtos, sem repetição.
 * Devolve [{ slide (índice 0..n-1), trecho, problema, correcao }].
 */
export function validarRevisaoFactual(dados, totalSlides) {
  const texto = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
  const vistos = new Set();
  return (Array.isArray(dados?.achados) ? dados.achados : []).map((a) => ({
    slide: Math.trunc(Number(a?.slide)) - 1,
    trecho: texto(a?.trecho, 200),
    problema: texto(a?.problema, 300),
    correcao: texto(a?.correcao, 300),
  })).filter((a) => a.slide >= 0 && a.slide < totalSlides && a.problema && !vistos.has(`${a.slide}:${a.problema}`) && vistos.add(`${a.slide}:${a.problema}`)).slice(0, 20);
}

/**
 * Marca os slides com o que precisa de revisão (`slide.revisao`): anacronismos (código) + achados da IA.
 * O professor vê "⚠ Revisar" no slide; editar ou refazer o slide limpa a marca. Devolve o total de marcas.
 */
export function marcarRevisaoNosSlides(deck, { achados = [], contexto = '', materia } = {}) {
  let total = 0;
  (deck?.slides || []).forEach((s, i) => {
    if (['capa', 'secao'].includes(s.tipo)) return;
    const itens = [];
    if (materia === 'historia') {
      for (const termo of anacronismosPossiveis(textoParaRevisao(s), contexto)) itens.push({ trecho: termo, problema: `Possível anacronismo: "${termo}" não existia no período desta aula.`, correcao: '', origem: 'codigo' });
    }
    for (const a of achados.filter((x) => x.slide === i)) itens.push({ trecho: a.trecho, problema: a.problema, correcao: a.correcao, origem: 'ia' });
    if (itens.length) { s.revisao = itens; total += itens.length; } else delete s.revisao;
  });
  return total;
}

const HUMANAS_E_ARTE = ['historia', 'geografia', 'filosofia', 'sociologia', 'arte'];

/** Avisos sobre o plano de aula (lista de textos). */
export function avisosDoPlano(materia, plano, visao) {
  const avisos = [];
  // a referência da fonte (autor, título, ano de publicação) não entra na checagem de datas
  const texto = [plano?.titulo, ...(plano?.objetivos || []), ...(plano?.etapas || []).map((e) => e.descricao), ...(visao?.fontes || []).map((f) => f.descricao)].join('. ');
  if (HUMANAS_E_ARTE.includes(materia)) avisos.push(...problemasDeDatas(texto));
  if (materia === 'historia') {
    for (const termo of anacronismosPossiveis(texto, `${plano?.titulo || ''} ${visao?.tema || ''}`)) avisos.push(`Possível anacronismo: "${termo}" não existia no período desta aula. Confira.`);
  }
  if (materia === 'quimica') for (const eq of equacoesDesbalanceadas(texto)) avisos.push(`Equação desbalanceada no plano: ${eq}`);
  if (materia === 'educacao_fisica' && Array.isArray(plano?.etapas)) {
    const nomes = plano.etapas.map((e) => e.nome.toLowerCase()).join(' ');
    if (!/aquec/.test(nomes)) avisos.push('O plano não tem aquecimento.');
    if (!/calma|alongamento/.test(nomes)) avisos.push('O plano não tem volta à calma.');
    const minutos = (t) => Number(String(t).match(/\d+/)?.[0]) || 0;
    const soma = plano.etapas.reduce((n, e) => n + minutos(e.duracao), 0);
    const total = (() => {
      const m = String(plano.duracao || '').match(/(\d+)\s*aulas?\s*de\s*(\d+)/i);
      return m ? Number(m[1]) * Number(m[2]) : minutos(plano.duracao);
    })();
    if (total && soma && Math.abs(soma - total) > 10) avisos.push(`As etapas somam ${soma} min, mas a aula tem ${total} min.`);
    if (riscosDoTexto(texto).length && !PALAVRAS_DE_SEGURANCA.test(`${plano.adaptacoes || ''} ${texto}`)) avisos.push('A atividade tem riscos e o plano não traz cuidados de segurança.');
  }
  return [...new Set(avisos)];
}

// ---------------------------------------------------------------------------
// Química: equações balanceadas
// ---------------------------------------------------------------------------

const SUBSCRITOS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
const ELEMENTO = /^[A-Z][a-z]?$/;

/** "Ca(OH)2" → { Ca: 1, O: 2, H: 2 } (null se não for uma fórmula química reconhecível). */
export function contarAtomos(formula) {
  const f = String(formula).replace(/[₀-₉]/g, (c) => SUBSCRITOS[c]).replace(/_\{?(\d+)\}?/g, '$1').replace(/\s/g, '').replace(/\((?:aq|s|l|g)\)$/i, '');
  if (!/^[A-Za-z0-9()]+$/.test(f) || !/[A-Z]/.test(f)) return null;
  const pilha = [{}];
  const re = /([A-Z][a-z]?)(\d*)|(\()|\)(\d*)/g;
  let m;
  let usado = 0;
  while ((m = re.exec(f))) {
    usado += m[0].length;
    if (m[1]) {
      if (!ELEMENTO.test(m[1])) return null;
      const topo = pilha[pilha.length - 1];
      topo[m[1]] = (topo[m[1]] || 0) + (m[2] ? Number(m[2]) : 1);
    } else if (m[3]) pilha.push({});
    else {
      if (pilha.length < 2) return null;
      const grupo = pilha.pop();
      const k = m[4] ? Number(m[4]) : 1;
      const topo = pilha[pilha.length - 1];
      for (const [el, n] of Object.entries(grupo)) topo[el] = (topo[el] || 0) + n * k;
    }
  }
  return usado === f.length && pilha.length === 1 ? pilha[0] : null;
}

/** Um termo "2 H2O"; palavras coladas ao redor ("Água H2", "H2O em") são descartadas pelo lado de fora. */
function termo(texto, descartarDoInicio) {
  const fichas = texto.trim().split(/\s+/);
  while (fichas.length) {
    const m = fichas.join(' ').match(/^(\d+)?\s*(.+)$/);
    const atomos = m && contarAtomos(m[2]);
    if (atomos) return { coef: m[1] ? Number(m[1]) : 1, atomos };
    if (fichas.length === 1) return null;
    if (descartarDoInicio) fichas.shift(); else fichas.pop();
  }
  return null;
}

function ladoDaEquacao(lado, esquerdo) {
  const termos = lado.split(/\s\+\s|\s*\+\s*(?=\d*\s*[A-Z])/).map((t) => t.trim()).filter(Boolean);
  const total = {};
  for (let i = 0; i < termos.length; i++) {
    const externo = esquerdo ? i === 0 : i === termos.length - 1; // só o termo de fora pode ter palavras soltas
    const t = termo(termos[i], esquerdo) ?? null;
    const exato = externo ? t : (() => { const m = termos[i].match(/^(\d+)?\s*(.+)$/); const at = m && contarAtomos(m[2]); return at ? { coef: m[1] ? Number(m[1]) : 1, atomos: at } : null; })();
    if (!exato) return null;
    for (const [el, n] of Object.entries(exato.atomos)) total[el] = (total[el] || 0) + n * exato.coef;
  }
  return total;
}

/** Equações do texto com os dois lados reconhecidos e número de átomos diferente (lista de equações). */
export function equacoesDesbalanceadas(texto) {
  const ruins = [];
  const limpo = String(texto || '').replace(/\$/g, '').replace(/\\rightarrow|\\to|→|=>|⟶/g, '->');
  for (const m of limpo.matchAll(/([A-Za-z0-9₀-₉()_{}+\s]{2,80}?)\s*->\s*([A-Za-z0-9₀-₉()_{}+\s]{2,80})/g)) {
    const esquerda = ladoDaEquacao(m[1].trim(), true);
    const direita = ladoDaEquacao(m[2].trim().replace(/[.,;]+$/, ''), false);
    if (!esquerda || !direita) continue;
    const el = new Set([...Object.keys(esquerda), ...Object.keys(direita)]);
    if ([...el].some((e) => (esquerda[e] || 0) !== (direita[e] || 0))) ruins.push(`${m[1].trim()} -> ${m[2].trim()}`.replace(/_\{?(\d+)\}?/g, '$1'));
  }
  return ruins;
}

/** Slides de Química com equação desbalanceada ganham a observação do professor. */
export function marcarEquacoesNosSlides(slides) {
  return slides.map((s) => {
    const texto = [s.formula, textoDoSlide(s)].join(' ');
    if (/balanceie|balancear|acerte os coeficientes/i.test(texto)) return s;
    const ruins = equacoesDesbalanceadas(texto);
    return ruins.length ? { ...s, notas: `${s.notas ? `${s.notas} ` : ''}⚠ Equação desbalanceada neste slide: ${ruins.join('; ')}.` } : s;
  });
}

// ---------------------------------------------------------------------------
// Redação: rubrica do ENEM (matriz de referência, 5 competências de 0 a 200)
// ---------------------------------------------------------------------------

export const RUBRICA_ENEM = [
  { competencia: 'Competência 1', nome: 'Domínio da modalidade escrita formal da língua portuguesa', pergunta: 'Ortografia, acentuação, pontuação, concordância, regência e sintaxe estão adequadas à norma culta?' },
  { competencia: 'Competência 2', nome: 'Compreensão da proposta e aplicação de conceitos de várias áreas do conhecimento', pergunta: 'O texto desenvolve o tema, é dissertativo-argumentativo e usa repertório sociocultural pertinente?' },
  { competencia: 'Competência 3', nome: 'Seleção, relação, organização e interpretação de informações em defesa de um ponto de vista', pergunta: 'Há projeto de texto, com tese clara e argumentos consistentes e bem encadeados?' },
  { competencia: 'Competência 4', nome: 'Conhecimento dos mecanismos linguísticos necessários para a construção da argumentação', pergunta: 'Os parágrafos e as ideias estão articulados por conectivos e recursos coesivos variados?' },
  { competencia: 'Competência 5', nome: 'Proposta de intervenção respeitando os direitos humanos', pergunta: 'Há agente, ação, meio ou modo, finalidade e detalhamento, sem ferir os direitos humanos?' },
];
export const NOTAS_ENEM = [0, 40, 80, 120, 160, 200];
export const AVISO_NOTA_ZERO = 'Nota zero: fuga total ao tema, texto que não seja dissertativo-argumentativo, até 7 linhas, cópia dos textos motivadores, texto em branco ou com partes desconectadas. Desrespeito aos direitos humanos zera a Competência 5. Confira a Cartilha do Participante do Enem vigente (Inep).';

/** Rubrica em linhas de texto (a "resolução" da proposta de redação no gabarito). */
export const rubricaEmLinhas = () => [
  ...RUBRICA_ENEM.map((c) => `${c.competencia} (0 a 200): ${c.nome}. ${c.pergunta}`),
  `Notas por competência: ${NOTAS_ENEM.join(', ')}. Total: de 0 a 1000.`,
  AVISO_NOTA_ZERO,
];

// Partes obrigatórias da instrução do ENEM: [como reconhecer no enunciado, frase a acrescentar se faltar].
// Só as que faltam entram (a IA costuma escrever parte delas; repetir tudo deixava a instrução duplicada).
const PARTES_DA_INSTRUCAO_ENEM = [
  [/dissertativo-argumentativo/i, 'Redija um texto dissertativo-argumentativo em modalidade escrita formal da língua portuguesa.'],
  [/\b8\s*a\s*30\s*linhas|\b30 linhas/i, 'O texto deve ter de 8 a 30 linhas.'],
  [/ponto de vista|argumentos/i, 'Selecione, organize e relacione argumentos e fatos em defesa de um ponto de vista.'],
  [/proposta de interven/i, 'Apresente uma proposta de intervenção com agente, ação, meio ou modo, finalidade e detalhamento.'],
  [/direitos humanos/i, 'A proposta deve respeitar os direitos humanos.'],
  [/n[ãa]o copie|sem copiar|c[óo]pia dos textos/i, 'Não copie os textos motivadores.'],
];

/** Instrução do ENEM com só as partes que faltam no enunciado ('' se nada falta). */
export function instrucaoQueFalta(enunciado) {
  return PARTES_DA_INSTRUCAO_ENEM.filter(([re]) => !re.test(String(enunciado || ''))).map(([, frase]) => frase).join(' ');
}

/**
 * Proposta de redação: o gabarito é a rubrica do ENEM (por código, nunca inventada pela IA) e as instruções
 * oficiais entram se a IA esqueceu. Questão fica fora da segunda resolução por outro modelo.
 */
export function prepararRedacao(questoes) {
  for (const q of questoes) {
    if (q.tipo !== 'discursiva') continue;
    q.proposta = true;
    const falta = instrucaoQueFalta(q.enunciado);
    if (falta) q.enunciado = `${String(q.enunciado).trim()}\nInstruções: ${falta}`;
    q.resposta = 'Corrija pela rubrica do ENEM: 5 competências, de 0 a 200 pontos cada (total de 0 a 1000).';
    q.resolucao = rubricaEmLinhas();
    q.verificacao = { resposta_verificador: null, confere: true, rubrica: true };
  }
  return questoes;
}

const CITACAO = /[“"]([^”"]{25,})[”"]\s*(?:\(([^)]+)\)|[—–-]\s*[A-ZÀ-Ú][\wÀ-ú. ]+)?/;
/** Citação literal em aspas: a IA pode ter inventado ou deturpado; o professor deve conferir a fonte. */
export const temCitacaoLiteral = (texto) => CITACAO.test(String(texto || '')) && /(disse|afirm|escreve|defend|segundo|para [A-Z]|—|–|\()/.test(String(texto));

// ---------------------------------------------------------------------------
// Validação das questões
// ---------------------------------------------------------------------------

export const NATUREZA = ['ciencias', 'fisica', 'quimica', 'biologia'];

const CITA_TEXTO = /\b(o texto|do texto|no texto|o trecho|do trecho|no trecho|o poema|o fragmento|a charge|a tirinha|o par[aá]grafo)\b/i;

/** Há um trecho citado (aspas) ou o enunciado é longo o bastante para conter o texto. */
function temTextoNoEnunciado(enunciado) {
  const citado = /[“"«][^”"»]{40,}[”"»]/.test(enunciado) || /\n.{40,}/.test(enunciado);
  return citado || enunciado.length > 280;
}

function alertasDeEstrutura(q) {
  const alertas = [];
  if (q.tipo === 'multipla') {
    const alt = (q.alternativas || []).map((a) => semAcento(a).trim().toLowerCase());
    if (alt.length !== 5) alertas.push(`A questão tem ${alt.length} alternativas (esperado: 5).`);
    if (new Set(alt).size !== alt.length) alertas.push('Há alternativas repetidas.');
    if (alt.some((a) => !a)) alertas.push('Há alternativa vazia.');
    const letra = String(q.resposta || '').trim().toUpperCase().match(/^\(?([A-E])\b/)?.[1];
    if (!letra || 'ABCDE'.indexOf(letra) >= alt.length) alertas.push('O gabarito não aponta uma alternativa existente.');
  } else if (!String(q.resposta ?? '').trim()) {
    alertas.push('A questão discursiva está sem resposta esperada.');
  }
  if (/\[CONFERIR\]/i.test(`${q.enunciado} ${(q.alternativas || []).join(' ')} ${q.resposta} ${(q.resolucao || []).join(' ')}`)) {
    alertas.push('Contém [CONFERIR]: o professor deve confirmar a informação ou a fonte.');
  }
  return alertas;
}

/** Alertas próprios da matéria para uma questão. */
function alertasDaMateria(materia, q) {
  const alertas = [];
  if (NATUREZA.includes(materia)) {
    const unidade = alertaDeUnidade(q);
    if (unidade) alertas.push(unidade);
    const riscos = riscosDoTexto(q.enunciado);
    if (riscos.length && q.tipo !== 'multipla' && !PALAVRAS_DE_SEGURANCA.test(q.enunciado)) alertas.push('A questão cita uma atividade com risco sem aviso de segurança.');
  }
  if (HUMANAS_E_ARTE.includes(materia)) {
    for (const p of problemasDeDatas(`${q.enunciado}. ${(q.alternativas || []).join('. ')}. ${q.resposta}`)) alertas.push(p);
  }
  if (materia === 'redacao' && q.proposta && (!/texto i\b/i.test(q.enunciado) || !/texto ii\b/i.test(q.enunciado))) {
    alertas.push('A proposta deve trazer ao menos dois textos motivadores (Texto I e Texto II).');
  }
  if (materia === 'quimica') {
    const textos = [q.resposta, ...(q.resolucao || []), ...(q.alternativas || [])];
    if (!/balanceie|balancear|acerte os coeficientes|complete a equa/i.test(q.enunciado)) textos.push(q.enunciado);
    for (const eq of equacoesDesbalanceadas(textos.join(' ; '))) alertas.push(`Equação desbalanceada: ${eq}`);
  }
  if (['filosofia', 'sociologia'].includes(materia) && temCitacaoLiteral(`${q.enunciado} ${q.resposta}`)) {
    alertas.push('Há uma citação literal atribuída a um autor: confirme a fonte e as palavras exatas, ou troque por paráfrase sem aspas.');
  }
  if (['geografia', 'sociologia'].includes(materia) && dadoSemFonte(q.enunciado)) alertas.push('A questão traz um dado numérico sem fonte nem ano.');
  if (materia === 'lingua_inglesa' && palavrasEmIngles(`${q.enunciado} ${(q.alternativas || []).join(' ')}`) < 2 && !/vocabul|tradu|significa|pron[uú]ncia|ingl[eê]s/i.test(q.enunciado)) {
    alertas.push('A questão de Inglês não traz texto ou frase em inglês.');
  }
  if (materia === 'lingua_portuguesa' && CITA_TEXTO.test(q.enunciado) && !temTextoNoEnunciado(q.enunciado)) {
    alertas.push('A questão se refere a um texto que não aparece no enunciado.');
  }
  return alertas;
}

/**
 * Valida as questões de uma prova (fora de Matemática). Escreve `q.verificacao.alertas` e, se houver
 * alerta, `q.verificacao.confere = false` (a tela mostra a questão em "revisar").
 */
export function validarQuestoesDaMateria(materia, questoes) {
  let total = 0;
  for (const q of questoes) {
    const alertas = [...alertasDeEstrutura(q), ...alertasDaMateria(materia || MATERIA_PADRAO, q)];
    q.verificacao = { ...(q.verificacao || { resposta_verificador: null, confere: null }), alertas };
    if (alertas.length) {
      q.verificacao.confere = false;
      total += 1;
    }
  }
  return total;
}

/**
 * Confere a edição manual de uma questão antes de salvar. Devolve { erros, questao }: `erros` vazio = pode salvar;
 * `questao` traz os campos já normalizados (texto sem espaços sobrando e a letra da resposta em maiúscula, de A à última
 * alternativa). Questão discursiva só exige enunciado e resposta.
 */
export function validarEdicaoDeQuestao({ tipo, enunciado, resposta, alternativas = [] }) {
  const erros = [];
  const texto = String(enunciado ?? '').trim();
  let gabarito = String(resposta ?? '').trim();
  if (!texto) erros.push('O enunciado não pode ficar vazio.');
  if (!gabarito) erros.push('A resposta não pode ficar vazia.');
  const lista = (alternativas || []).map((a) => String(a).trim()).filter(Boolean);
  if (tipo === 'multipla') {
    if (lista.length < 2) erros.push('Uma questão de múltipla escolha precisa de pelo menos 2 alternativas.');
    if (lista.length > 5) erros.push('Use no máximo 5 alternativas (A a E).');
    if (gabarito) {
      const ultima = 'ABCDE'[Math.min(Math.max(lista.length, 1), 5) - 1];
      const letra = gabarito.toUpperCase().match(/^\(?([A-E])[).:]?$/)?.[1];
      if (!letra || letra > ultima) erros.push(`A resposta deve ser uma letra de A a ${ultima} (as alternativas existentes).`);
      else gabarito = letra;
    }
  }
  return { erros, questao: { enunciado: texto, resposta: gabarito, ...(tipo === 'multipla' ? { alternativas: lista } : {}) } };
}

/** Nome do validador usado na matéria (aparece na conferência do gabarito). */
export const nomeDoValidador = (materia) => ({
  ciencias: 'unidades e segurança',
  historia: 'datas, séculos e fontes',
  geografia: 'datas e dados com fonte',
  lingua_inglesa: 'texto em inglês e estrutura',
  arte: 'datas e estrutura',
  educacao_fisica: 'estrutura das questões',
  fisica: 'unidades e estrutura (+ SymPy)',
  quimica: 'equações balanceadas, unidades e estrutura (+ SymPy)',
  biologia: 'segurança e estrutura',
  filosofia: 'citações, datas e estrutura',
  sociologia: 'dados com fonte, citações e estrutura',
  redacao: 'rubrica do ENEM',
  lingua_portuguesa: 'texto-base e estrutura',
}[materia] || 'estrutura das questões');
