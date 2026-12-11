// Gera o SQL com todas as habilidades da BNCC (texto oficial) a partir de public/core/bncc-dados.js.
// Uso: node scripts/bncc-sql.js > supabase/migrations/20261211000001_bncc_completa.sql
//      node scripts/bncc-sql.js --max-bytes=22000 [--saida=supabase/bncc-em-partes]   (arquivos pequenos para colar no celular)
// O teste "BNCC do código é a mesma do SQL" (test/unidade.test.js) confere o arquivo gerado.

import { BNCC, FONTE_BNCC } from '../public/core/bncc.js';

const sql = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const linhas = BNCC.map((h) => `  (${[
  sql(h.codigo), sql(h.etapa), sql(h.componente), `'{${h.anos.join(',')}}'`, h.competencia ?? 'null', sql(h.texto), sql(h.resumo),
].join(', ')})`);

const cabecalho = `-- BNCC: ${BNCC.length} habilidades (6º ao 9º ano do Ensino Fundamental e Ensino Médio), texto oficial.
-- Fonte: ${FONTE_BNCC.documento} (${FONTE_BNCC.orgao}), ${FONTE_BNCC.url}
-- Arquivo gerado por scripts/bncc-sql.js a partir de public/core/bncc-dados.js. Não edite à mão.
-- Rode depois de 20261211000000_materias.sql. Pode ser rodado mais de uma vez.
`;
const comando = (itens) => `insert into public.bncc (codigo, etapa, componente, anos, competencia, texto, resumo) values
${itens.join(',\n')}
on conflict (codigo) do update set
  etapa = excluded.etapa,
  componente = excluded.componente,
  anos = excluded.anos,
  competencia = excluded.competencia,
  texto = excluded.texto,
  resumo = coalesce(excluded.resumo, public.bncc.resumo);
`;

// Sem opções: um arquivo só (a migration). Com --max-bytes=N --saida=pasta: vários arquivos pequenos, para colar no
// SQL Editor do Supabase pelo celular (a colagem de um arquivo de 270 KB é cortada no meio).
const arg = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1];
const limite = Number(arg('max-bytes') || 0); // tamanho aproximado de cada parte
if (!limite) {
  process.stdout.write(cabecalho + comando(linhas));
} else {
  const { mkdirSync, writeFileSync, rmSync } = await import('node:fs');
  const pasta = arg('saida') || 'supabase/bncc-em-partes';
  rmSync(pasta, { recursive: true, force: true });
  mkdirSync(pasta, { recursive: true });
  const grupos = [[]];
  let bytes = 0;
  for (const l of linhas) {
    if (bytes + l.length > limite && grupos.at(-1).length) { grupos.push([]); bytes = 0; }
    grupos.at(-1).push(l);
    bytes += l.length;
  }
  grupos.forEach((itens, i) => {
    const numero = String(i + 1).padStart(2, '0');
    writeFileSync(`${pasta}/parte-${numero}-de-${String(grupos.length).padStart(2, '0')}.sql`,
      `-- BNCC, parte ${i + 1} de ${grupos.length} (${itens.length} habilidades). Gerado por scripts/bncc-sql.js --max-bytes=${limite}. Não edite à mão.\n-- Rode TODAS as partes (qualquer ordem), depois de 20261211000000_materias.sql. Pode ser rodado mais de uma vez.\n${comando(itens)}`);
  });
}
