// Teste de ponta a ponta no navegador (Playwright), no modo demo (banco em memória + IA simulada).
// Rodar: npm run e2e   (NÃO faz parte do `npm test` do CI: é lento e precisa do Chromium)
//
// O Playwright não está no package.json: usa o instalado no ambiente (require global). Sem ele, os testes são pulados.
// As CDNs (KaTeX, pptxgenjs, docx, fontes) são bloqueadas com page.route: o app precisa funcionar sem elas.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../..', import.meta.url));
let playwright = null;
try {
  playwright = createRequire(import.meta.url)('playwright');
} catch {
  console.warn('[e2e] Playwright não encontrado: instale-o globalmente (npm i -g playwright) para rodar estes testes.');
}
const pular = !playwright && 'Playwright não instalado';

let servidor;
let base;
let navegador;
let pagina;
const errosDaPagina = [];

/** Porta livre: abre um servidor na porta 0 e devolve a porta que o sistema escolheu. */
const portaLivre = () => new Promise((ok, falha) => {
  const s = createServer();
  s.once('error', falha);
  s.listen(0, () => { const { port } = s.address(); s.close(() => ok(port)); });
});

async function esperarServidor(url, tentativas = 100) {
  for (let i = 0; i < tentativas; i++) {
    try { if ((await fetch(`${url}/v1/status`)).ok) return; } catch { /* ainda subindo */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('O server.js não respondeu.');
}

/** Página nova com CDNs bloqueadas e coleta de erros de JavaScript. */
async function novaPagina(contexto) {
  // no contexto (e não só na página): vale também para abas abertas pelo app, como a do "Apresentar"
  await contexto.route(/cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/, (r) => r.fulfill({ status: 200, body: '', contentType: 'text/javascript' }));
  const p = await contexto.newPage();
  p.on('pageerror', (e) => errosDaPagina.push(`${p.url()}: ${e.message}`));
  return p;
}

// O <label> envolve o controle: localizar pelo texto do <span> do rótulo
const controle = (p, rotulo) => p.locator(`label.campo:has(> span:text-is("${rotulo}")) :is(select,input,textarea)`).first();
const aba = (p, nome) => p.getByRole('tab', { name: new RegExp(nome) });
const ultimoAviso = (p) => p.locator('.toast').last();

async function entrar(p, email) {
  await p.goto(base);
  await p.getByLabel(/e-mail/i).fill(email);
  await p.getByRole('button', { name: 'Entrar', exact: true }).click();
  await p.waitForSelector('h1:text-is("Minhas aulas")');
}

async function novaAula(p, { etapa, serie, materia, assunto, habilidade }) {
  await p.goto(`${base}/#/nova`);
  await controle(p, 'Etapa').selectOption(etapa);
  await controle(p, 'Série').selectOption(serie);
  await controle(p, 'Matéria').selectOption(materia);
  if (habilidade) {
    await p.locator('.mais-opcoes summary').click();
    await p.locator('.habilidade-opcao', { hasText: habilidade }).click();
    await p.locator('.mais-opcoes summary').click();
    assert.match(await p.locator('.mais-opcoes summary').innerText(), new RegExp(`BNCC: ${habilidade}`), 'o resumo diz o que está valendo');
  }
  await controle(p, 'Assunto').fill(assunto);
  await p.getByRole('button', { name: 'Gerar plano de aula' }).click();
  await p.waitForSelector('.documento h3', { timeout: 30000 });
}

async function gerarParte(p, nomeAba, botao, pronto) {
  await aba(p, nomeAba).click();
  await p.getByRole('button', { name: botao, exact: true }).click();
  await p.waitForSelector(`text=${pronto}`, { timeout: 60000 });
}

before(async () => {
  if (pular) return;
  const porta = await portaLivre();
  base = `http://localhost:${porta}`;
  servidor = spawn(process.execPath, ['server.js'], {
    cwd: RAIZ,
    env: { ...process.env, PORT: String(porta), DB_MEMORIA: '1', LLM_MOCK: '1' },
    stdio: 'ignore',
  });
  await esperarServidor(base);
  navegador = await playwright.chromium.launch();
  pagina = await novaPagina(await navegador.newContext({ viewport: { width: 1280, height: 900 } }));
  await entrar(pagina, 'e2e@escola.br');
});

after(async () => {
  await navegador?.close();
  servidor?.kill();
});

test('login no modo demo e selo de pedidos à IA', { skip: pular }, async () => {
  // topo sem detalhe técnico: provedores e cota só aparecem quando há problema (detalhes em chaves.html)
  assert.equal(await pagina.locator('#status-uso').isVisible(), false, 'cota folgada: sem selo');
  assert.match(await pagina.locator('#status-uso').getAttribute('title'), /de 400 pedidos à IA hoje/);
  assert.equal(await pagina.locator('#status-provedores').isVisible(), false, 'IA configurada: sem "IA: gemini → groq"');
  assert.equal(await pagina.locator('footer').innerText().then((t) => /versão/i.test(t)), false, 'versão fora do rodapé');
  // primeiro acesso: biblioteca vazia mostra o guia de 3 passos
  await pagina.waitForSelector('text=Sua primeira aula em 3 passos');
  assert.equal(await pagina.locator('.passo-guia').count(), 3);
  await pagina.locator('label.campo:has(> span:text-is("Buscar")) input').fill('nada disso');
  await pagina.waitForSelector('text=Nenhuma aula com esses filtros.');
  await pagina.getByRole('button', { name: 'Limpar filtros' }).click();
  await pagina.waitForSelector('text=Sua primeira aula em 3 passos');
  assert.equal(await pagina.locator('#menu a[aria-current="page"]').textContent(), 'Minhas aulas');
});

test('nova aula: aviso (não bloqueante) quando o assunto não aparece na BNCC da série', { skip: pular }, async () => {
  const p = pagina;
  await p.goto(`${base}/#/nova`);
  await controle(p, 'Etapa').selectOption('fundamental');
  await controle(p, 'Série').selectOption('8');
  await controle(p, 'Matéria').selectOption('ciencias');
  await controle(p, 'Assunto').fill('Densidade e flutuação');
  const aviso = p.locator('.aviso-atencao', { hasText: 'não aparece na BNCC do 8º ano de Ciências' });
  await aviso.waitFor({ timeout: 5000 });
  await controle(p, 'Assunto').fill('Fontes de energia');
  await aviso.waitFor({ state: 'hidden', timeout: 5000 });
  assert.equal(await p.getByRole('button', { name: 'Gerar plano de aula' }).isEnabled(), true, 'não bloqueia');
});

test('Fundamental (História 7º): plano, slides, avaliação, gabarito, correção com linha errada e versões A/B', { skip: pular }, async () => {
  const p = pagina;
  await novaAula(p, { etapa: 'fundamental', serie: '7', materia: 'historia', assunto: 'Grandes navegações', habilidade: 'EF07HI06' });
  assert.match(await p.locator('.documento').first().innerText(), /EF07HI06/, 'habilidade escolhida no plano');
  assert.equal(await p.locator('.aviso-ia').count(), 1, 'aviso de conteúdo gerado por IA');

  await gerarParte(p, 'Slides', 'Gerar slides', 'Apresentar');
  // botões de ícone com nome acessível
  assert.equal(await p.getByRole('button', { name: 'Editar slide 3' }).count(), 1);
  assert.equal(await p.getByRole('button', { name: 'Refazer slide 3 com a IA' }).count(), 1);
  assert.equal(await p.getByRole('button', { name: 'Gostei deste conteúdo', exact: true }).count(), 1);
  const capa = p.locator('.miniatura-capa').first();
  assert.equal(await capa.locator('.capa-rotulo').textContent(), 'História');
  assert.equal(await capa.locator('.capa-pi').count(), 0, 'π só em Matemática');

  // modo Apresentar: um slide por vez, fundo escuro na capa, navegação e contador (sem Reveal/CDN)
  const [apresentacao] = await Promise.all([p.context().waitForEvent('page'), p.getByRole('button', { name: /Apresentar/ }).click()]);
  apresentacao.on('pageerror', (e) => errosDaPagina.push(`apresentação: ${e.message}`));
  await apresentacao.waitForSelector('.palco > section:not([hidden])');
  const visiveis = () => apresentacao.locator('.palco > section:not([hidden])');
  assert.equal(await visiveis().count(), 1, 'um slide por vez');
  assert.match(await apresentacao.locator('#contador').textContent(), /^1 \/ \d+$/);
  const capaFundo = await visiveis().evaluate((s) => getComputedStyle(s).backgroundColor);
  const capaTitulo = await visiveis().locator('h1').evaluate((h) => getComputedStyle(h).color);
  assert.equal(capaFundo, 'rgb(31, 78, 121)', 'capa com fundo azul-escuro');
  assert.equal(capaTitulo, 'rgb(255, 255, 255)', 'título branco legível');
  await apresentacao.keyboard.press('ArrowRight');
  assert.match(await apresentacao.locator('#contador').textContent(), /^2 \//);
  assert.equal(await visiveis().evaluate((s) => getComputedStyle(s).backgroundColor), 'rgb(22, 58, 92)', 'divisor de seção com fundo escuro');
  await apresentacao.getByRole('button', { name: 'Slide anterior' }).click();
  assert.match(await apresentacao.locator('#contador').textContent(), /^1 \//);
  await apresentacao.close();

  await gerarParte(p, 'Avaliação', 'Gerar avaliação', 'Gerar outra avaliação');
  await aba(p, 'Gabarito').click();
  assert.match(await p.locator('.aviso-atencao').first().textContent(), /questão 3/, 'divergência da 2ª resolução');

  // correção em lote: a linha errada é apontada e o texto colado continua na caixa
  await aba(p, 'Correção').click();
  const colado = 'Ana: A B C D\nlinha sem formato\nBia: D C B A';
  await controle(p, 'Respostas da turma').fill(colado);
  await p.getByRole('button', { name: 'Corrigir' }).click();
  await p.waitForSelector('#erros-correcao .erro');
  assert.match(await p.locator('#erros-correcao .erro').first().textContent(), /Linha 2/);
  assert.equal(await controle(p, 'Respostas da turma').inputValue(), colado, 'texto colado preservado');
  assert.ok(await p.locator('text=Desempenho por habilidade da BNCC').count(), 'as linhas boas foram corrigidas');

  // versões A/B: avisa que apaga a correção e cria a versão B
  await aba(p, 'Avaliação').click();
  await p.getByRole('button', { name: /Versões A e B/ }).click();
  assert.match(await p.locator('.modal p').first().textContent(), /apaga a correção em lote/);
  await p.getByRole('button', { name: 'Continuar' }).click();
  await p.waitForSelector('text=Versões A e B criadas.');
  await aba(p, 'Correção').click();
  assert.equal(await p.locator('text=Desempenho por habilidade da BNCC').count(), 0, 'correção apagada também na tela');
});

test('Médio (Redação 3ª série): plano, avaliação e gabarito com a rubrica do ENEM', { skip: pular }, async () => {
  const p = pagina;
  await novaAula(p, { etapa: 'medio', serie: '3', materia: 'redacao', assunto: 'Texto dissertativo-argumentativo' });
  await gerarParte(p, 'Avaliação', 'Gerar avaliação', 'Gerar outra avaliação');
  await aba(p, 'Gabarito').click();
  const gabarito = await p.locator('.documento').innerText();
  assert.match(gabarito, /Corrija pela rubrica do ENEM/);
  assert.match(gabarito, /Competência 5 \(0 a 200\)/);
  assert.equal((gabarito.match(/redija um texto dissertativo-argumentativo/gi) || []).length, 1, 'instrução do ENEM sem duplicar');
});

test('aula interativa publicada: desafio vazio orienta o aluno e o resultado chega ao professor', { skip: pular }, async () => {
  const p = pagina;
  await novaAula(p, { etapa: 'medio', serie: '1', materia: 'matematica', assunto: 'Função afim' });
  await gerarParte(p, 'Slides', 'Gerar slides', 'Apresentar');
  await gerarParte(p, 'Aula interativa', 'Gerar aula interativa', 'Gerar de novo');
  await p.locator('label.opcao', { hasText: 'Link para os alunos' }).locator('input').check();
  await p.waitForSelector('.link-publico input');
  const link = await p.locator('.link-publico input').inputValue();
  assert.match(link, /\/a\/[\w-]+$/);

  const aluno = await novaPagina(await navegador.newContext({ viewport: { width: 390, height: 844 } }));
  await aluno.goto(link);
  await aluno.waitForSelector('.desafio');
  const dados = await aluno.evaluate(() => JSON.parse(document.getElementById('proff-dados').textContent).jogos);

  // desafio com campo vazio: explica o formato e não gasta tentativa
  const primeiro = aluno.locator('.desafio').first();
  await primeiro.getByRole('button', { name: 'Conferir' }).click();
  assert.match(await primeiro.locator('.feedback').textContent(), /Digite um número/);
  assert.equal(await primeiro.locator('input').isDisabled(), false);

  // completa todos os jogos para liberar o envio
  for (let i = 0; i < dados.quiz.length; i++) {
    await aluno.locator('.alternativa').nth(dados.quiz[i].correta).click();
    await aluno.getByRole('button', { name: i < dados.quiz.length - 1 ? 'Próxima pergunta ▶' : 'Concluir quiz' }).click();
  }
  for (const [i, v] of dados.verdadeiro_falso.entries()) {
    await aluno.locator('.vf').nth(i).getByRole('button', { name: v.verdadeiro ? '👍 Verdadeiro' : '👎 Falso' }).click();
  }
  const colunas = aluno.locator('.pares .coluna');
  for (const [i, par] of dados.pares.entries()) {
    await colunas.nth(0).locator('button').nth(i).click();
    await colunas.nth(1).locator('button', { hasText: par.significado }).first().click();
  }
  for (const [i, d] of dados.desafios.entries()) {
    const caixa = aluno.locator('.desafio').nth(i);
    await caixa.locator('input').fill(String(d.resposta).replace('.', ','));
    await caixa.getByRole('button', { name: 'Conferir' }).click();
  }
  // sem apelido: aviso em vez de silêncio
  await aluno.waitForSelector('text=Enviar ao professor');
  await aluno.getByRole('button', { name: 'Enviar ao professor' }).click();
  assert.match(await aluno.locator('.envio-resultado [role=alert]').textContent(), /nome ou apelido/);
  await aluno.getByLabel('Seu nome ou apelido').fill('Aluno E2E');
  await aluno.getByRole('button', { name: 'Enviar ao professor' }).click();
  await aluno.waitForSelector('text=Resultado enviado!');
  assert.equal(await aluno.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'página do aluno sem rolagem lateral');

  await aba(p, 'Resultados').click();
  await p.waitForSelector('text=Aluno E2E');
});

test('planejamento anual e "Detalhar este bimestre"', { skip: pular }, async () => {
  const p = pagina;
  await p.goto(`${base}/#/bimestre`);
  await controle(p, 'Período').selectOption('anual');
  await controle(p, 'Série').selectOption('8');
  await controle(p, 'Matéria').selectOption('geografia');
  await controle(p, 'Conteúdos do período').fill('Regionalização do mundo; América Latina; Globalização; África; Ásia; Urbanização');
  await p.getByRole('button', { name: 'Planejar o ano letivo' }).click();
  await p.waitForSelector('text=4º bimestre', { timeout: 30000 });
  assert.match(await p.locator('.planejamento .dica').first().textContent(), /Habilidades da BNCC da série previstas no ano: \d+ de \d+/);
  await p.getByRole('button', { name: 'Detalhar este bimestre' }).first().click();
  await p.waitForSelector('text=Sequência de aulas', { timeout: 30000 });
  assert.equal(await p.locator('text=Ver o planejamento anual de onde este bimestre saiu').count(), 1);
  await p.waitForSelector('text=Baixar .docx', { timeout: 30000 });
});

test('celular estreito (360 px): telas sem rolagem lateral', { skip: pular }, async () => {
  const p360 = await novaPagina(await navegador.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true }));
  await entrar(p360, 'e2e@escola.br');
  for (const rota of ['#/aulas', '#/nova', '#/bimestre', '#/turmas', '#/banco', '#/comunidade']) {
    await p360.goto(`${base}/${rota}`);
    await p360.waitForTimeout(500);
    assert.equal(await p360.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${rota} em 360 px`);
  }
});

test('celular (390 px): telas principais sem rolagem lateral e alvos de toque de 44 px', { skip: pular }, async () => {
  const cel = await novaPagina(await navegador.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
  await entrar(cel, 'e2e@escola.br');
  for (const rota of ['#/aulas', '#/nova', '#/bimestre', '#/turmas', '#/banco', '#/comunidade']) {
    await cel.goto(`${base}/${rota}`);
    await cel.waitForTimeout(600);
    const r = await cel.evaluate(() => ({
      lateral: document.documentElement.scrollWidth > innerWidth + 1,
      pequenos: [...document.querySelectorAll('#app button, #app a.botao, #menu a, #menu button')]
        .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent.trim()),
    }));
    assert.equal(r.lateral, false, `${rota}: rolagem lateral`);
    assert.deepEqual(r.pequenos, [], `${rota}: alvos menores que 44 px`);
  }
  // menu recolhido num botão com o nome da tela; abre e fecha
  const menu = cel.locator('.botao-menu');
  assert.equal(await menu.isVisible(), true);
  assert.equal(await cel.locator('#itens-menu').isVisible(), false, 'menu recolhido');
  await menu.click();
  assert.equal(await cel.locator('#itens-menu').isVisible(), true);
  assert.equal(await menu.getAttribute('aria-expanded'), 'true');
  // aula no celular: partes da aula numa lista (sem abas cortadas) e "Excluir aula" separado
  await cel.goto(`${base}/#/aulas`);
  await cel.locator('.cartao-aula').first().click();
  await cel.waitForSelector('.abas-celular select');
  assert.equal(await cel.locator('.abas').isVisible(), false, 'abas escondidas no celular');
  await cel.locator('.abas-celular select').selectOption('slides'); // a aula mais recente (Matemática) tem slides
  await cel.waitForSelector('text=Baixar .pptx');
  assert.equal(await cel.locator('.zona-perigo button', { hasText: 'Excluir aula' }).count(), 1);
  assert.equal(await cel.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'aula sem rolagem lateral');
  await cel.locator('.zona-perigo button').click();
  assert.match(await cel.locator('.modal p').first().textContent(), /não dá para desfazer/);
  await cel.getByRole('button', { name: 'Cancelar' }).click();
});

// Capturas para olhar: E2E_FOTOS=/pasta npm run e2e
const foto = (p, nome, o = {}) => (process.env.E2E_FOTOS ? p.screenshot({ path: `${process.env.E2E_FOTOS}/${nome}.png`, ...o }) : null);

test('cartão-resposta: o cartão impresso pelo app é lido de uma foto torta e entra na correção', { skip: pular }, async () => {
  const p = pagina;
  await novaAula(p, { etapa: 'medio', serie: '1', materia: 'matematica', assunto: 'Função afim' });
  await gerarParte(p, 'Slides', 'Gerar slides', 'Apresentar');
  await gerarParte(p, 'Avaliação', 'Gerar avaliação', 'Gerar outra avaliação');
  await aba(p, 'Correção').click();
  await p.evaluate(() => { window.print = () => {}; });
  await p.getByRole('button', { name: 'Imprimir cartões' }).click();
  await controle(p, 'Quantos alunos?').fill('3');
  await p.getByRole('button', { name: 'Imprimir', exact: true }).click();
  assert.equal(await p.locator('.cartoes-impressao .cartao-resposta').count(), 3);
  await p.emulateMedia({ media: 'print' });
  await foto(p, 'cartoes-impressos', { fullPage: true });
  await p.emulateMedia({ media: 'screen' });

  // pinta nº 14 e as respostas A, B, C… e "fotografa" com perspectiva
  const { svg, total } = await p.evaluate(() => {
    const s = document.querySelector('.cartao-resposta').cloneNode(true);
    const bolas = [...s.querySelectorAll('circle')];
    const pintar = (c) => c.setAttribute('fill', '#223');
    pintar(bolas[1]); pintar(bolas[10 + 4]);
    const linhas = new Map();
    for (const c of bolas.slice(20)) { const k = `${Math.floor((c.getAttribute('cx') - 52) / 40)}|${c.getAttribute('cy')}`; linhas.set(k, [...(linhas.get(k) || []), c]); }
    [...linhas.values()].forEach((l, i) => pintar(l[i % l.length]));
    return { svg: s.outerHTML, total: linhas.size };
  });
  assert.ok(total > 0);
  const papel = await p.context().newPage();
  await papel.setViewportSize({ width: 1200, height: 900 });
  await papel.setContent(`<body style="margin:0;background:#8a7a66;perspective:1400px;display:grid;place-items:center;height:900px"><div style="background:#f4f1ea;width:980px;transform:rotateX(18deg) rotateY(-12deg) rotateZ(4deg)">${svg}</div></body>`);
  const imagem = await papel.screenshot({ type: 'jpeg', quality: 70 });
  await foto(papel, 'cartao-foto');
  await papel.close();
  const caixa = p.locator('textarea').first();
  await p.locator('input[aria-label="Fotos dos cartões"]').setInputFiles([{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: imagem }]);
  await p.waitForSelector('text=1 cartão lido');
  const esperado = `14: ${Array.from({ length: total }, (_, i) => 'ABCDE'[i % 5]).join(' ')}`;
  assert.equal(await caixa.inputValue(), esperado);
  await foto(p, 'correcao-cartao', { fullPage: true });
  await p.getByRole('button', { name: 'Corrigir', exact: true }).click();
  await p.waitForSelector('h2:text-is("Desempenho da turma")');
  assert.equal(await p.locator('td', { hasText: /^14$/ }).count(), 1);
  // imagem que não é cartão: explica o que fazer
  const nada = await p.locator('header').first().screenshot();
  await p.locator('input[aria-label="Fotos dos cartões"]').setInputFiles([{ name: 'b.png', mimeType: 'image/png', buffer: nada }]);
  await p.waitForSelector('text=não achei um cartão');
});

test('discursivas: sugerir, ajustar uma nota, aceitar o resto e ver no desempenho', { skip: pular }, async () => {
  const p = pagina;
  await controle(p, 'Respostas dos alunos').fill('14: resposta bem explicada, com o cálculo e a unidade.\n\nBia: não sei');
  await p.getByRole('button', { name: 'Sugerir notas' }).click();
  await p.locator('.modal').getByRole('button', { name: 'Sugerir notas' }).click();
  await p.waitForSelector('text=2 notas para revisar');
  await foto(p, 'discursivas', { fullPage: true });
  const bia = p.locator('.resposta-aluno', { hasText: 'Bia' });
  await bia.locator('input').fill('2,5');
  await bia.getByRole('button', { name: 'Aceitar nota' }).click();
  await p.waitForSelector('text=1 nota para revisar');
  await p.getByRole('button', { name: /Aceitar 1 sem alerta/ }).click();
  await p.getByRole('button', { name: 'Aceitar', exact: true }).click();
  await p.waitForSelector('text=Todas as notas revisadas');
  await p.waitForSelector('text=0,25 de 1');
  await foto(p, 'desempenho', { fullPage: true });
});

test('avaliação montada do banco: escolhe, troca e substitui', { skip: pular }, async () => {
  const p = pagina;
  await aba(p, 'Avaliação').click();
  await p.getByRole('button', { name: /Montar do banco/ }).click();
  await p.waitForSelector('text=Nenhum pedido à IA é gasto');
  const grade = p.locator('.grade-dificuldade').first();
  await grade.locator('input').first().fill('3');
  await p.locator('.grade-dificuldade').nth(1).locator('input').first().fill('1');
  await p.getByRole('button', { name: 'Sortear questões' }).click();
  await p.waitForSelector('text=Prévia: 4 questões');
  await p.getByRole('button', { name: 'Tirar a questão 1' }).click();
  await p.waitForSelector('text=Prévia: 3 questões');
  await foto(p, 'banco');
  await p.getByRole('button', { name: 'Usar estas questões' }).click();
  await p.waitForSelector('text=/Substituir a avaliação apaga .*correção das discursivas/');
  await p.getByRole('button', { name: 'Continuar', exact: true }).click();
  await p.waitForSelector('text=Avaliação montada');
});

test('imagem no slide: busca no Commons (simulado), crédito na tela; envio do aparelho', { skip: pular }, async () => {
  const p = pagina;
  const cor = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; const x = c.getContext('2d'); x.fillStyle = '#3a7'; x.fillRect(0, 0, 640, 480); x.fillStyle = '#fff'; x.fillRect(80, 200, 480, 60); return c.toDataURL('image/png').split(',')[1]; });
  const png = Buffer.from(cor, 'base64');
  await p.context().route(/upload\.wikimedia\.org/, (r) => r.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: png }));
  await p.context().route(/commons\.wikimedia\.org\/w\/api/, (r) => r.fulfill({ status: 200, headers: { 'Access-Control-Allow-Origin': '*' }, json: { query: { pages: [{ index: 1, title: 'File:Grafico.png', imageinfo: [{ thumburl: 'https://upload.wikimedia.org/g.png', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Grafico.png', mime: 'image/png', width: 900, extmetadata: { Artist: { value: '<b>Maria</b> <img src=x onerror="window.invadiu=1">' }, LicenseShortName: { value: 'CC BY-SA 4.0' } } }] }] } } }));
  await aba(p, 'Slides').click();
  await p.getByRole('button', { name: /^Colocar imagem no slide/ }).first().click();
  await p.getByRole('button', { name: 'Buscar', exact: true }).click();
  await p.locator('.opcao-imagem').first().waitFor();
  await foto(p, 'imagem-busca');
  await p.locator('.opcao-imagem').first().click();
  await p.waitForSelector('.miniatura-slide .imagem-slide:has-text("Maria · CC BY-SA 4.0 · Wikimedia Commons")');
  assert.equal(await p.evaluate(() => window.invadiu), undefined);
  await foto(p, 'slides-miniaturas');
  await p.getByRole('button', { name: /^Colocar imagem no slide/ }).first().click();
  const enviar = p.getByRole('button', { name: 'Enviar imagem' });
  await controle(p, 'Imagem').setInputFiles([{ name: 'foto.png', mimeType: 'image/png', buffer: png }]);
  await enviar.click();
  await p.waitForSelector('text=Informe de quem é a imagem');
  await controle(p, 'De quem é a imagem (crédito)').fill('Profa. Ana');
  await enviar.click();
  await p.waitForSelector('.miniatura-slide .imagem-slide:has-text("Imagem: Profa. Ana")');
  // apresentação: a imagem cabe no slide
  const [tela] = await Promise.all([p.context().waitForEvent('page'), p.getByRole('button', { name: /Apresentar/ }).or(p.getByRole('link', { name: /Apresentar/ })).first().click()]);
  await tela.setViewportSize({ width: 1280, height: 720 });
  await tela.waitForSelector('.slide');
  for (let i = 0; i < 30 && !(await tela.locator('.slide-com-imagem:visible').count()); i++) { await tela.keyboard.press('ArrowRight'); await tela.waitForTimeout(60); }
  for (let i = 0; i < 6; i++) { // revela os tópicos sem sair do slide
    const antes = await tela.locator('.slide-com-imagem:visible h2').textContent();
    await tela.keyboard.press('ArrowRight');
    await tela.waitForTimeout(60);
    if (await tela.locator('.slide-com-imagem:visible h2').count() === 0 || await tela.locator('.slide-com-imagem:visible h2').textContent() !== antes) { await tela.keyboard.press('ArrowLeft'); await tela.waitForTimeout(100); break; }
  }
  await foto(tela, 'apresentar-imagem');
  const cabe = await tela.evaluate(() => { const s = [...document.querySelectorAll('.slide-com-imagem')].find((x) => x.offsetParent); const r = s.getBoundingClientRect(); return [...s.querySelectorAll('img,figcaption,li,.destaque')].every((e) => { const b = e.getBoundingClientRect(); return b.right <= r.right + 1 && b.bottom <= r.bottom + 1; }); });
  assert.ok(cabe, 'texto e imagem dentro do slide');
  await tela.close();
});

test('celular (390 px): correção, banco e imagem sem rolagem lateral', { skip: pular }, async () => {
  const p = pagina;
  await p.setViewportSize({ width: 390, height: 844 });
  const semRolagem = async (nome) => { await foto(p, `cel-${nome}`, { fullPage: nome === 'correcao' }); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), nome); };
  await p.getByRole('button', { name: /^Colocar imagem no slide/ }).first().click();
  await p.getByRole('button', { name: 'Buscar', exact: true }).click();
  await p.locator('.opcao-imagem').first().waitFor();
  await semRolagem('imagem');
  await p.keyboard.press('Escape');
  await p.locator('.abas-celular select').selectOption('avaliacao');
  await p.getByRole('button', { name: /Montar do banco/ }).click();
  await p.getByRole('button', { name: 'Sortear questões' }).click();
  await p.waitForSelector('text=Prévia');
  await p.locator('.previa-banco').scrollIntoViewIfNeeded();
  await semRolagem('banco');
  await p.keyboard.press('Escape');
  await p.locator('.abas-celular select').selectOption('correcao');
  await controle(p, 'Respostas dos alunos').fill('Bia: uma resposta explicada para a questão');
  await p.getByRole('button', { name: 'Sugerir notas' }).click();
  await p.locator('.modal').getByRole('button', { name: 'Sugerir notas' }).click();
  await p.waitForSelector('.resposta-aluno');
  await semRolagem('correcao');
  const baixos = await p.evaluate(() => [...document.querySelectorAll('.bloco-discursivas button, .bloco-cartao button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent));
  assert.deepEqual(baixos, [], 'alvos de toque');
  await p.setViewportSize({ width: 1280, height: 900 });
});

// ---------- percepção de velocidade ----------
/** Segura as respostas da API que casam com `url` por `ms` (rede lenta). Devolve quem desliga. */
async function redeLenta(p, url, ms) {
  const atrasar = async (rota) => { await new Promise((r) => setTimeout(r, ms)); await rota.continue().catch(() => {}); };
  await p.route(url, atrasar);
  return () => p.unroute(url, atrasar);
}

test('rede lenta: a tela abre na hora com esqueleto, o filtro não apaga a lista e a resposta atrasada não troca a tela', { skip: pular }, async () => {
  const p = pagina;
  await p.goto(`${base}/#/turmas`);
  await p.waitForSelector('h1:text-is("Turmas")');
  const normal = await redeLenta(p, /\/v1\/aulas/, 1200);
  await p.evaluate(() => { location.hash = '#/aulas'; });
  await p.waitForSelector('h1:text-is("Minhas aulas")', { timeout: 600 });
  await p.waitForSelector('.grade-cartoes .esqueleto', { timeout: 600 });
  await p.waitForTimeout(400); // o esqueleto só aparece depois de 0,15 s
  await foto(p, 'esqueleto-aulas');
  await p.waitForSelector('a.cartao-aula');
  assert.equal(await p.locator('.esqueleto').count(), 0);
  await controle(p, 'Buscar').fill('Função');
  await p.waitForSelector('.grade-cartoes[aria-busy="true"] a.cartao-aula', { timeout: 1000 });
  await p.waitForSelector('.grade-cartoes:not([aria-busy]) a.cartao-aula');
  // abre a aula e desiste antes de ela chegar
  await p.locator('a.cartao-aula').first().click();
  await p.waitForSelector('.esqueleto-aula', { timeout: 600 });
  await p.waitForTimeout(400);
  await foto(p, 'esqueleto-aula');
  await p.evaluate(() => { location.hash = '#/turmas'; });
  await p.waitForTimeout(1600);
  assert.equal(await p.locator('h1:text-is("Turmas")').count(), 1, 'continua em Turmas');
  assert.equal(await p.locator('.cabecalho-aula').count(), 0);
  await normal();
});

test('formulários: erro junto do campo, na hora; formatos livres; opções recolhidas com o padrão à vista', { skip: pular }, async () => {
  const p = pagina;
  await p.goto(`${base}/#/turmas`);
  await p.getByRole('button', { name: 'Cadastrar turma' }).click();
  const nome = controle(p, 'Nome da turma');
  await p.waitForSelector('.erro-campo:text-is("Informe o nome da turma.")');
  assert.equal(await nome.getAttribute('aria-invalid'), 'true');
  assert.equal(await nome.evaluate((c) => c === document.activeElement), true, 'foco no campo com erro');
  await nome.pressSequentially('7');
  assert.equal(await p.locator('.erro-campo:visible').count(), 0, 'some ao digitar');
  await nome.fill('7º B');
  await controle(p, 'Ano letivo').fill('26');
  await nome.focus();
  await p.waitForSelector('.erro-campo:text-is("Informe um ano entre 2000 e 2100.")');
  await foto(p, 'erro-no-campo');
  await controle(p, 'Ano letivo').fill('ano 2.026');
  await p.getByRole('button', { name: 'Cadastrar turma' }).click();
  await p.waitForSelector('.cartao h3:text-is("7º B")');
  assert.match(await p.locator('.cartao', { hasText: '7º B' }).last().innerText(), /2026/);

  // nova aula: a última série e matéria voltam escolhidas; o opcional fica recolhido
  await p.goto(`${base}/#/nova`);
  assert.deepEqual([await controle(p, 'Série').inputValue(), await controle(p, 'Matéria').inputValue()], ['1', 'matematica']);
  assert.match(await p.locator('.mais-opcoes summary').innerText(), /o Proff sugere as habilidades · nível Regular/);
  await foto(p, 'nova-aula');
  await p.locator('.mais-opcoes summary').click();
  const filtro = controle(p, 'Filtrar habilidades');
  await filtro.fill('em13 mat-302');
  await p.waitForSelector('.habilidade-opcao:has-text("EM13MAT302")');
  assert.equal(await p.locator('.habilidade-opcao').count(), 1);
  await filtro.fill('funcoes');
  assert.ok(await p.locator('.habilidade-opcao', { hasText: 'funções' }).count(), 'sem acento também acha');
});

test('mudança otimista: aparece na hora e, se o servidor falhar, volta com "Tentar de novo"', { skip: pular }, async () => {
  const p = pagina;
  await p.goto(`${base}/#/aulas`);
  await p.locator('a.cartao-aula').first().click();
  const gostei = p.getByRole('button', { name: 'Gostei deste conteúdo', exact: true });
  await gostei.waitFor();
  const falhar = async (rota) => { await new Promise((r) => setTimeout(r, 500)); await rota.fulfill({ status: 500, json: { erro: 'Servidor fora do ar.' } }); };
  await p.route(/\/avaliar$/, falhar);
  await gostei.click();
  assert.equal(await gostei.getAttribute('aria-pressed'), 'true', 'marca antes da resposta');
  await p.waitForSelector('.toast-erro:has-text("Desfizemos a mudança")');
  assert.equal(await gostei.getAttribute('aria-pressed'), 'false', 'desfeita');
  await foto(p, 'desfeito');
  await p.unroute(/\/avaliar$/, falhar);
  await p.getByRole('button', { name: 'Tentar de novo' }).click();
  await p.waitForSelector('text=Obrigado pela avaliação!');
  assert.equal(await gostei.getAttribute('aria-pressed'), 'true');

  const bimestre = controle(p, 'Bimestre');
  const antes = await bimestre.inputValue();
  const recusar = (rota) => (rota.request().method() === 'PATCH' ? rota.fulfill({ status: 500, json: { erro: 'Falhou.' } }) : rota.continue());
  await p.route(/\/v1\/aulas\/[\w-]+$/, recusar);
  await bimestre.selectOption('3');
  await p.waitForSelector('text=O bimestre não foi salvo.');
  assert.equal(await bimestre.inputValue(), antes, 'o seletor mostra o que está salvo');
  await p.unroute(/\/v1\/aulas\/[\w-]+$/, recusar);
});

test('espera com prazo ao refazer um slide; telas novas cabem no celular', { skip: pular }, async () => {
  const p = pagina;
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator('.abas-celular select').selectOption('slides');
  const normal = await redeLenta(p, /regerar-slide$/, 1500);
  await p.getByRole('button', { name: /^Refazer slide/ }).first().click();
  await p.getByRole('button', { name: 'Refazer', exact: true }).click();
  await p.waitForSelector('.miniatura[aria-busy="true"] .espera:has-text("Refazendo este slide… faltam cerca de")');
  await p.locator('.espera').scrollIntoViewIfNeeded();
  await foto(p, 'cel-espera');
  await p.waitForSelector('text=Slide refeito.');
  assert.equal(await p.locator('.espera').count(), 0);
  await normal();
  for (const [rota, nome] of [['#/nova', 'nova'], ['#/banco', 'banco'], ['#/turmas', 'turmas']]) {
    await p.goto(`${base}/${rota}`);
    await p.waitForSelector('#app h1, #app h2');
    if (await p.locator('.mais-opcoes summary').count()) await p.locator('.mais-opcoes summary').click();
    if (rota === '#/turmas') await p.getByRole('button', { name: 'Cadastrar turma' }).click();
    await p.waitForTimeout(300);
    await foto(p, `cel-${nome}-aberta`);
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, `${rota}: rolagem lateral`);
  }
  await p.setViewportSize({ width: 1280, height: 900 });
});

test('nenhum erro de JavaScript em nenhuma página', { skip: pular }, () => {
  assert.deepEqual(errosDaPagina, []);
});
