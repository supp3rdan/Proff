// Proff: aplicativo do professor (versão com servidor na Vercel e banco no Supabase).
// Navegação por rotas no endereço (#/aulas, #/aula/<id>, ...).

import { iniciarSessao, telaLogin, sair, sessao, nomeUsuario, abrirDefinirSenha } from './js/sessao.js?v=__VERSAO__';
import { el, $, substituir, botao, ocupado, aviso, mostrarErro } from './js/ui.js?v=__VERSAO__';
import { get } from './js/api.js?v=__VERSAO__';
import { seloDeUso } from './core/texto.js?v=__VERSAO__';
import { telaAula } from './js/views/aula.js?v=__VERSAO__';
import {
  telaNovaAula, telaAulas, telaTurmas, telaPainelTurma, telaBimestre, telaSequencia, telaBanco, telaComunidade,
} from './js/views/listas.js?v=__VERSAO__';

const app = $('#app');
const menu = $('#menu');
let sairDaTela = null; // limpeza da tela atual (ex.: parar de acompanhar tarefas)
let preenchimento = null; // dados para "nova aula" vindos do bimestre

const ITENS_MENU = [
  ['#/nova', 'Nova aula'],
  ['#/aulas', 'Minhas aulas'],
  ['#/bimestre', 'Planejamento'],
  ['#/turmas', 'Turmas'],
  ['#/banco', 'Banco de questões'],
  ['#/comunidade', 'Comunidade'],
];

const ctx = {
  navegar: (hash) => { location.hash = hash; },
  novaAulaDe: (dados) => { preenchimento = dados; location.hash = '#/nova'; },
};

function desenharMenu() {
  if (!sessao.usuario) return substituir(menu);
  const secao = location.hash.split('/')[1] || 'aulas';
  const atual = `#/${{ aula: 'aulas', turma: 'turmas', sequencia: 'bimestre' }[secao] || secao}`;
  // no celular o menu recolhe num botão com o nome da tela atual (não quebra em várias linhas)
  const itens = el('div', { classe: 'menu-principal', id: 'itens-menu' }, ITENS_MENU.map(([href, texto]) =>
    el('a', { href, texto, classe: atual === href ? 'ativo' : '', 'aria-current': atual === href ? 'page' : null })));
  const nomeAtual = ITENS_MENU.find(([href]) => href === atual)?.[1] || 'Menu';
  const abrir = botao(`☰ ${nomeAtual}`, () => {
    const aberto = itens.classList.toggle('aberto');
    abrir.setAttribute('aria-expanded', String(aberto));
  }, 'botao botao-menu');
  abrir.setAttribute('aria-expanded', 'false');
  abrir.setAttribute('aria-controls', 'itens-menu');
  substituir(menu,
    abrir,
    itens,
    el('div', { classe: 'usuario' }, [
      el('span', { classe: 'meta', texto: nomeUsuario() }),
      sessao.supabase ? botao('Senha', () => abrirDefinirSenha(), 'botao botao-pequeno') : null,
      botao('Sair', ocupado('Saindo…', async () => { await sair(); history.replaceState(null, '', '#/aulas'); rotear(); }), 'botao botao-pequeno'),
    ])
  );
}

/** Pedidos à IA que restam hoje (o limite diário vira à meia-noite de Manaus). */
export async function atualizarUso() {
  const selo = $('#status-uso');
  if (!sessao.usuario) return (selo.hidden = true);
  try {
    const u = await get('uso');
    // discreto: só aparece quando a cota do dia está acabando (detalhe técnico fica no título do selo)
    const s = seloDeUso(u);
    selo.textContent = s.texto;
    selo.title = `${u.restantes} de ${u.limite} pedidos à IA hoje (cada geração faz vários pedidos). O limite volta à meia-noite (horário de Manaus).`;
    selo.classList.toggle('status-alerta', s.alerta);
    selo.hidden = !s.mostrar;
  } catch {
    selo.hidden = true;
  }
}
window.addEventListener('proff:uso', atualizarUso);

async function rotear() {
  sairDaTela?.();
  sairDaTela = null;
  desenharMenu();
  atualizarUso();
  if (!sessao.usuario) return telaLogin(app, () => { location.hash = location.hash || '#/aulas'; rotear(); });

  const [, rota, parametro] = (location.hash || '#/aulas').split('/');
  window.scrollTo(0, 0);
  try {
    switch (rota) {
      case 'nova': {
        const dados = preenchimento || {};
        preenchimento = null;
        return await telaNovaAula(app, ctx, dados);
      }
      case 'aula':
        sairDaTela = await telaAula(app, parametro, ctx);
        return;
      case 'turmas':
        return await telaTurmas(app);
      case 'turma':
        return await telaPainelTurma(app, parametro);
      case 'bimestre':
        return await telaBimestre(app);
      case 'sequencia':
        sairDaTela = await telaSequencia(app, parametro, ctx);
        return;
      case 'banco':
        return await telaBanco(app);
      case 'comunidade':
        return await telaComunidade(app, ctx);
      default:
        return await telaAulas(app);
    }
  } catch (erro) {
    mostrarErro(app, erro);
  }
}

// impressão: só o documento escolhido (plano, prova ou gabarito)
window.addEventListener('afterprint', () => delete document.body.dataset.imprimir);
window.addEventListener('hashchange', rotear);
// "Pular para o conteúdo": foca a área principal sem trocar o #hash (a navegação do app usa o hash)
document.querySelector('.pular')?.addEventListener('click', (e) => { e.preventDefault(); app.focus(); });

(async () => {
  try {
    await iniciarSessao(rotear);
    const s = sessao.status;
    // só avisa quando a IA não está configurada; os provedores ficam na página de configuração (chaves.html)
    const statusIa = $('#status-provedores');
    statusIa.textContent = s.provedores.length ? '' : 'IA não configurada';
    statusIa.hidden = Boolean(s.provedores.length);
    statusIa.classList.toggle('status-alerta', !s.provedores.length);
    if (s.autenticacao === 'demo') $('#faixa-demo').hidden = false;
  } catch (erro) {
    aviso('Não foi possível falar com o servidor.', 'erro');
    return mostrarErro(app, new Error(`O servidor do Proff não respondeu (${erro.message}). Confira a configuração da Vercel.`));
  }
  rotear();
})();
