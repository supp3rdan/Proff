alter table public.eventos_ia add column if not exists tokens integer;
create or replace function public.contar_aulas_turma(p_professor uuid)
returns table(turma_id uuid, total bigint) language sql stable set search_path = pg_catalog as $$
  select a.turma_id,count(*) from public.aulas a where a.professor_id=p_professor
  and a.turma_id is not null group by a.turma_id;
$$;
revoke execute on function public.contar_aulas_turma(uuid) from public,anon,authenticated;
grant execute on function public.contar_aulas_turma(uuid) to service_role;
