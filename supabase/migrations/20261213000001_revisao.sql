alter table public.aulas add column if not exists revisao bigint not null default 0;
create or replace function public.revisar_aula() returns trigger language plpgsql
set search_path = pg_catalog as $$
begin
  new.revisao := old.revisao + 1;
  return new;
end $$;
drop trigger if exists aulas_revisao on public.aulas;
create trigger aulas_revisao before update on public.aulas
for each row execute function public.revisar_aula();
