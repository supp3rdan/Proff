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
  await p.waitForSelector('.habilidade-opcao, .lista-habilidades .vazio');
  if (habilidade) await p.locator('.habilidade-opcao', { hasText: habilidade }).click();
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

test('nenhum erro de JavaScript em nenhuma página', { skip: pular }, () => {
  assert.deepEqual(errosDaPagina, []);
});
