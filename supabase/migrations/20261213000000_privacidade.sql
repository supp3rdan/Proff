-- Comunidade passa exclusivamente pela projeção da API. Mantém "aulas próprias".
drop policy if exists "aulas da comunidade" on public.aulas;

revoke execute on function public.registrar_uso(uuid), public.travar_tarefa(uuid,integer),
  public.saude_provedores(integer) from public, anon, authenticated;
grant execute on function public.registrar_uso(uuid), public.travar_tarefa(uuid,integer),
  public.saude_provedores(integer) to service_role;
alter function public.registrar_uso(uuid) set search_path = pg_catalog;
alter function public.travar_tarefa(uuid,integer) set search_path = pg_catalog;
alter function public.saude_provedores(integer) set search_path = pg_catalog;
