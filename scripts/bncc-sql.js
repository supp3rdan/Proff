// Gera o SQL com todas as habilidades da BNCC (texto oficial) a partir de public/core/bncc-dados.js.
// Uso: node scripts/bncc-sql.js > supabase/migrations/20261211000001_bncc_completa.sql
// O teste "BNCC do código é a mesma do SQL" (test/unidade.test.js) confere o arquivo gerado.

import { BNCC, FONTE_BNCC } from '../public/core/bncc.js';

const sql = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const linhas = BNCC.map((h) => `  (${[
  sql(h.codigo), sql(h.etapa), sql(h.componente), `'{${h.anos.join(',')}}'`, h.competencia ?? 'null', sql(h.texto), sql(h.resumo),
].join(', ')})`);

process.stdout.write(`-- BNCC: ${BNCC.length} habilidades (6º ao 9º ano do Ensino Fundamental e Ensino Médio), texto oficial.
-- Fonte: ${FONTE_BNCC.documento} (${FONTE_BNCC.orgao}), ${FONTE_BNCC.url}
-- Arquivo gerado por scripts/bncc-sql.js a partir de public/core/bncc-dados.js. Não edite à mão.
-- Rode depois de 20261211000000_materias.sql. Pode ser rodado mais de uma vez.
insert into public.bncc (codigo, etapa, componente, anos, competencia, texto, resumo) values
${linhas.join(',\n')}
on conflict (codigo) do update set
  etapa = excluded.etapa,
  componente = excluded.componente,
  anos = excluded.anos,
  competencia = excluded.competencia,
  texto = excluded.texto,
  resumo = coalesce(excluded.resumo, public.bncc.resumo);
`);
