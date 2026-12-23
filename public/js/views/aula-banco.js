// Montar a avaliação com questões do banco: o professor escolhe habilidades, quantidade e dificuldade, vê a prévia e troca o que quiser.

import { get, post } from '../api.js?v=__VERSAO__';
import { el, substituir, botao, ocupado, aviso, janela, campo, seletor, rotular, rotuloAula, renderizarMatematica } from '../ui.js?v=__VERSAO__';
import { semRepetidas, resumoDoBanco, sortearQuestoes, substituta, ordenarProva, DIFICULDADES, MAX_QUESTOES } from '../../core/banco.js?v=__VERSAO__';
import { contagem } from '../../core/texto.js?v=__VERSAO__';

const NOME_TIPO = { multipla: 'múltipla escolha', discursiva: 'discursiva' };

export async function montarDoBanco(ctx) {
  const { t } = ctx;
  const materia = ctx.materia();
  let questoes;
  let nomes = {};
  try {
    const [banco, bncc] = await Promise.all([
      get(`questoes?serie=${t.aula.serie}&materia=${materia}`),
      get(`bncc?materia=${encodeURIComponent(materia)}&serie=${encodeURIComponent(t.aula.serie)}`).catch(() => ({ habilidades: [] })),
    ]);
    questoes = semRepetidas(banco.questoes);
    nomes = Object.fromEntries(bncc.habilidades.map((h) => [h.codigo, h.resumo || h.texto]));
  } catch (erro) {
    return aviso(erro.message, 'erro');
  }
  if (!questoes.length) return aviso('Seu banco ainda não tem questões desta série e matéria. Elas entram sozinhas quando você gera avaliações.');
  const r = resumoDoBanco(questoes);
  const temProva = Boolean(ctx.estado().prova);

  const caixas = r.habilidades.map(({ codigo, n }) => {
    const caixa = el('input', { type: 'checkbox', value: codigo });
    return { caixa, rotulo: el('label', { classe: 'habilidade-opcao' }, [caixa, el('span', {}, [el('strong', { texto: codigo }), ` ${nomes[codigo] || ''} (${n})`])]) };
  });
  const numero = (valor) => el('input', { type: 'number', min: '0', max: String(MAX_QUESTOES), value: String(valor), inputmode: 'numeric' });
  const grade = Object.fromEntries(['multipla', 'discursiva'].map((tipo) => [tipo, {
    qualquer: numero(Math.min(tipo === 'multipla' ? 5 : 2, r.total[tipo])), ...Object.fromEntries(DIFICULDADES.map((d) => [d, numero(0)])),
  }]));
  const modo = seletor([['substituir', 'Substituir a avaliação atual'], ['somar', 'Acrescentar à avaliação atual']], 'substituir');
  const previa = el('div', { classe: 'previa-banco', 'aria-live': 'polite' });
  let escolhidas = [];
  let faltam = [];

  const habilidades = () => caixas.filter((c) => c.caixa.checked).map((c) => c.caixa.value);
  function sortear() {
    const pedidos = Object.entries(grade).flatMap(([tipo, campos]) => Object.entries(campos)
      .map(([nivel, c]) => ({ tipo, nivel: nivel === 'qualquer' ? null : nivel, quantidade: Math.min(MAX_QUESTOES, Math.max(0, Math.round(Number(c.value)) || 0)) }))
      .filter((p) => p.quantidade));
    const total = pedidos.reduce((s, p) => s + p.quantidade, 0);
    if (!total) return aviso('Diga quantas questões você quer.', 'erro');
    if (total > MAX_QUESTOES) return aviso(`Até ${MAX_QUESTOES} questões por avaliação.`, 'erro');
    ({ escolhidas, faltam } = sortearQuestoes(questoes, { habilidades: habilidades(), pedidos }));
    desenharPrevia();
  }

  const usar = botao('Usar estas questões', ocupado('Montando…', async () => {
    const substituirProva = !temProva || modo.value === 'substituir';
    if (temProva && !(await ctx.confirmarPerdas(ctx.perdasDoGabarito(), substituirProva ? 'Substituir a avaliação' : 'Acrescentar questões'))) return;
    try {
      const { prova, verificacao } = await post(`aulas/${t.aula.id}/questoes-do-banco`, { ids: escolhidas.map((q) => q.id), substituir: substituirProva });
      Object.assign(t.aula.estado, { prova, verificacao: substituirProva ? verificacao : t.aula.estado.verificacao, versoes: null, correcao: null });
      if (substituirProva) t.aula.estado.questoes = {};
      t.rascunhoCorrecao = null;
      t.versao = 'original';
      j.fechar();
      aviso('Avaliação montada. Confira o gabarito antes de aplicar.');
      ctx.redesenhar();
    } catch (erro) {
      aviso(erro.message, 'erro');
    }
  }), 'botao botao-primario');

  function desenharPrevia() {
    usar.disabled = !escolhidas.length;
    if (!escolhidas.length) return substituir(previa, faltam.length ? el('p', { classe: 'aviso aviso-atencao', texto: 'Nenhuma questão do banco atende a esta escolha. Mude as habilidades ou a dificuldade.' }) : null);
    substituir(previa,
      el('h3', { texto: `Prévia: ${contagem(escolhidas.length, 'questão', 'questões')}` }),
      faltam.length ? el('p', { classe: 'aviso aviso-atencao', texto: `O banco não tem tudo o que você pediu. Faltaram: ${faltam.map((f) => `${f.quantidade} de ${NOME_TIPO[f.tipo]}${f.nivel ? ` (${f.nivel})` : ''}`).join(', ')}.` }) : null,
      el('ol', { classe: 'lista-banco' }, escolhidas.map((q, i) => el('li', { classe: 'item-banco' }, [
        el('span', {}, [
          el('small', { classe: 'meta', texto: `${i + 1}. ${NOME_TIPO[q.tipo]}${q.nivel ? ` · ${q.nivel}` : ''} · ${q.assunto}${q.habilidades?.length ? ` · ${q.habilidades.join(', ')}` : ''}` }),
          el('span', { texto: q.enunciado }),
        ]),
        el('div', { classe: 'acoes-previa' }, [
          rotular(botao('🔄', () => {
            const outra = substituta(questoes, q, escolhidas.map((x) => x.id), { habilidades: habilidades() });
            if (!outra) return aviso('Não há outra questão parecida no banco.', 'erro');
            escolhidas = ordenarProva(escolhidas.map((x) => (x === q ? outra : x)));
            desenharPrevia();
          }, 'botao-icone'), `Trocar a questão ${i + 1}`),
          rotular(botao('✕', () => { escolhidas = escolhidas.filter((x) => x !== q); desenharPrevia(); }, 'botao-icone'), `Tirar a questão ${i + 1}`),
        ]),
      ]))),
    );
    renderizarMatematica(previa);
  }

  const j = janela('Montar avaliação do banco', [
    el('p', { classe: 'dica', texto: `${rotuloAula(t.aula)}: ${contagem(r.total.multipla, 'questão', 'questões')} de múltipla escolha e ${contagem(r.total.discursiva, 'discursiva')}. Nenhum pedido à IA é gasto.` }),
    caixas.length ? el('fieldset', { classe: 'campo grupo-habilidades' }, [el('legend', { texto: 'Habilidades (nenhuma marcada = todas)' }), el('div', { classe: 'lista-habilidades' }, caixas.map((c) => c.rotulo))]) : null,
    ...Object.entries(grade).map(([tipo, campos]) => el('fieldset', { classe: 'campo grade-dificuldade' }, [
      el('legend', { texto: tipo === 'multipla' ? 'Múltipla escolha' : 'Discursivas' }),
      ...Object.entries(campos).map(([nivel, c]) => campo(nivel === 'qualquer' ? 'Qualquer nível' : nivel[0].toUpperCase() + nivel.slice(1), c)),
    ])),
    temProva ? campo('Nesta aula', modo) : null,
    el('div', { classe: 'acoes acoes-esquerda' }, botao('Sortear questões', sortear)),
    previa,
  ], { larga: true, acoes: [botao('Cancelar', () => j.fechar()), usar] });
  usar.disabled = true;
}
