-- Proff para todas as matérias: Ensino Fundamental anos finais (6º ao 9º ano) e Ensino Médio (1ª a 3ª série).
-- Pode ser rodado mais de uma vez. Ordem: 20261124000000_proff.sql → 20261125000000_planejamento_detalhado.sql
-- → este arquivo → 20261211000001_bncc_completa.sql (texto oficial das habilidades).
-- Aulas, turmas, sequências e questões que já existem viram "Matemática" na etapa da série.
-- Nenhum dado de aluno é guardado aqui.

-- ---------------------------------------------------------------------------
-- Catálogo de matérias (espelho de public/core/catalogo.js; o teste compara)
-- ---------------------------------------------------------------------------
create table if not exists public.materias (
  id text primary key check (id ~ '^[a-z_]{3,30}$'),
  nome text not null,
  etapas text[] not null check (cardinality(etapas) > 0 and etapas <@ array['fundamental', 'medio']::text[]),
  ordem smallint not null default 0
);

insert into public.materias (id, nome, etapas, ordem) values
  ('lingua_portuguesa', 'Língua Portuguesa', array['fundamental','medio'], 1),
  ('redacao', 'Redação', array['medio'], 2),
  ('matematica', 'Matemática', array['fundamental','medio'], 3),
  ('ciencias', 'Ciências', array['fundamental'], 4),
  ('fisica', 'Física', array['medio'], 5),
  ('quimica', 'Química', array['medio'], 6),
  ('biologia', 'Biologia', array['medio'], 7),
  ('historia', 'História', array['fundamental','medio'], 8),
  ('geografia', 'Geografia', array['fundamental','medio'], 9),
  ('filosofia', 'Filosofia', array['medio'], 10),
  ('sociologia', 'Sociologia', array['medio'], 11),
  ('lingua_inglesa', 'Língua Inglesa', array['fundamental','medio'], 12),
  ('arte', 'Arte', array['fundamental','medio'], 13),
  ('educacao_fisica', 'Educação Física', array['fundamental','medio'], 14)
on conflict (id) do update set nome = excluded.nome, etapas = excluded.etapas, ordem = excluded.ordem;

alter table public.materias enable row level security;
drop policy if exists "matérias públicas" on public.materias;
create policy "matérias públicas" on public.materias for select to anon, authenticated using (true);

-- etapa a partir da série quando o insert não informa (6–9 fundamental, 1–3 médio)
create or replace function public.preencher_etapa()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.etapa is null then
    new.etapa := case when new.serie between 1 and 3 then 'medio' else 'fundamental' end;
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Aulas: etapa, matéria e até 3 habilidades BNCC escolhidas pelo professor
-- ---------------------------------------------------------------------------
alter table public.aulas add column if not exists etapa text;
alter table public.aulas add column if not exists materia text;
alter table public.aulas add column if not exists habilidades text[] not null default '{}';
update public.aulas set etapa = case when serie between 1 and 3 then 'medio' else 'fundamental' end where etapa is null;
update public.aulas set materia = 'matematica' where materia is null;
alter table public.aulas alter column etapa set not null;
alter table public.aulas alter column materia set default 'matematica';
alter table public.aulas alter column materia set not null;
alter table public.aulas drop constraint if exists aulas_serie_check;
alter table public.aulas drop constraint if exists aulas_etapa_serie;
alter table public.aulas add constraint aulas_etapa_serie
  check ((etapa = 'medio' and serie between 1 and 3) or (etapa = 'fundamental' and serie between 6 and 9));
alter table public.aulas drop constraint if exists aulas_materia_fkey;
alter table public.aulas add constraint aulas_materia_fkey foreign key (materia) references public.materias (id);
alter table public.aulas drop constraint if exists aulas_habilidades_max;
alter table public.aulas add constraint aulas_habilidades_max check (cardinality(habilidades) <= 3);
drop trigger if exists aulas_etapa on public.aulas;
create trigger aulas_etapa before insert on public.aulas for each row execute function public.preencher_etapa();
create index if not exists aulas_professor_materia on public.aulas (professor_id, materia, serie);
drop index if exists public.aulas_comunidade;
create index if not exists aulas_comunidade_materia on public.aulas (comunidade, materia, serie) where comunidade;

-- ---------------------------------------------------------------------------
-- Turmas: etapa e matérias que o professor dá nela
-- ---------------------------------------------------------------------------
alter table public.turmas add column if not exists etapa text;
alter table public.turmas add column if not exists materias text[] not null default '{}';
update public.turmas set etapa = case when serie between 1 and 3 then 'medio' else 'fundamental' end where etapa is null;
alter table public.turmas alter column etapa set not null;
alter table public.turmas drop constraint if exists turmas_serie_check;
alter table public.turmas drop constraint if exists turmas_etapa_serie;
alter table public.turmas add constraint turmas_etapa_serie
  check ((etapa = 'medio' and serie between 1 and 3) or (etapa = 'fundamental' and serie between 6 and 9));
alter table public.turmas drop constraint if exists turmas_materias_max;
alter table public.turmas add constraint turmas_materias_max check (cardinality(materias) <= 14);
drop trigger if exists turmas_etapa on public.turmas;
create trigger turmas_etapa before insert on public.turmas for each row execute function public.preencher_etapa();

-- ---------------------------------------------------------------------------
-- Sequências (bimestre): etapa e matéria
-- ---------------------------------------------------------------------------
alter table public.sequencias add column if not exists etapa text;
alter table public.sequencias add column if not exists materia text;
update public.sequencias set etapa = case when serie between 1 and 3 then 'medio' else 'fundamental' end where etapa is null;
update public.sequencias set materia = 'matematica' where materia is null;
alter table public.sequencias alter column etapa set not null;
alter table public.sequencias alter column materia set default 'matematica';
alter table public.sequencias alter column materia set not null;
alter table public.sequencias drop constraint if exists sequencias_serie_check;
alter table public.sequencias drop constraint if exists sequencias_etapa_serie;
alter table public.sequencias add constraint sequencias_etapa_serie
  check ((etapa = 'medio' and serie between 1 and 3) or (etapa = 'fundamental' and serie between 6 and 9));
alter table public.sequencias drop constraint if exists sequencias_materia_fkey;
alter table public.sequencias add constraint sequencias_materia_fkey foreign key (materia) references public.materias (id);
drop trigger if exists sequencias_etapa on public.sequencias;
create trigger sequencias_etapa before insert on public.sequencias for each row execute function public.preencher_etapa();

-- ---------------------------------------------------------------------------
-- Banco de questões: etapa, matéria e habilidades (filtro por habilidade)
-- ---------------------------------------------------------------------------
alter table public.questoes add column if not exists etapa text;
alter table public.questoes add column if not exists materia text;
alter table public.questoes add column if not exists habilidades text[] not null default '{}';
update public.questoes set etapa = case when serie between 1 and 3 then 'medio' else 'fundamental' end where etapa is null;
update public.questoes set materia = 'matematica' where materia is null;
alter table public.questoes alter column etapa set not null;
alter table public.questoes alter column materia set default 'matematica';
alter table public.questoes alter column materia set not null;
alter table public.questoes drop constraint if exists questoes_etapa_serie;
alter table public.questoes add constraint questoes_etapa_serie
  check ((etapa = 'medio' and serie between 1 and 3) or (etapa = 'fundamental' and serie between 6 and 9));
alter table public.questoes drop constraint if exists questoes_materia_fkey;
alter table public.questoes add constraint questoes_materia_fkey foreign key (materia) references public.materias (id);
drop trigger if exists questoes_etapa on public.questoes;
create trigger questoes_etapa before insert on public.questoes for each row execute function public.preencher_etapa();
create index if not exists questoes_professor_materia on public.questoes (professor_id, materia, serie, criado_em desc);
create index if not exists questoes_habilidades on public.questoes using gin (habilidades);

-- ---------------------------------------------------------------------------
-- BNCC: todas as habilidades do 6º ao 9º ano e do Ensino Médio (texto oficial).
-- As linhas vêm de 20261211000001_bncc_completa.sql (gerado por scripts/bncc-sql.js).
-- ---------------------------------------------------------------------------
alter table public.bncc drop constraint if exists bncc_codigo_check;
alter table public.bncc drop constraint if exists bncc_competencia_check;
alter table public.bncc drop constraint if exists bncc_codigo_formato;
alter table public.bncc add constraint bncc_codigo_formato
  check (codigo ~ '^E(F(0[6-9]|67|69|89)[A-Z]{2}[0-9]{2}|M13[A-Z]{2,3}[0-9]{2,3})$');
alter table public.bncc alter column competencia drop not null;
alter table public.bncc alter column resumo drop not null;
alter table public.bncc add column if not exists texto text;
alter table public.bncc add column if not exists etapa text;
alter table public.bncc add column if not exists componente text;
alter table public.bncc add column if not exists anos smallint[] not null default '{}';
alter table public.bncc drop constraint if exists bncc_etapa_valida;
alter table public.bncc add constraint bncc_etapa_valida check (etapa is null or etapa in ('fundamental', 'medio'));
alter table public.bncc drop constraint if exists bncc_competencia_valida;
alter table public.bncc add constraint bncc_competencia_valida check (competencia is null or competencia between 1 and 7);
create index if not exists bncc_componente on public.bncc (etapa, componente);
-- RLS da bncc continua a mesma: leitura pública ("bncc pública"), escrita só pelo service_role.
