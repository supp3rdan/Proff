alter table public.resultados add column if not exists tentativa uuid;
create unique index if not exists resultados_tentativa on public.resultados(aula_id,tentativa);

-- Serializa o limite por aula e confere a revisão usada no cálculo.
create or replace function public.enviar_resultado(p_aula uuid, p_revisao bigint, p_tentativa uuid,
  p_apelido text, p_acertos integer, p_total integer, p_detalhes jsonb)
returns integer language plpgsql security definer set search_path = pg_catalog as $$
begin
  perform 1 from public.aulas where id=p_aula and publica and revisao=p_revisao for update;
  if not found then return 409; end if;
  if exists(select from public.resultados where aula_id=p_aula and tentativa=p_tentativa) then return 200; end if;
  if (select count(*) from public.resultados where aula_id=p_aula and criado_em > now()-interval '10 minutes') >= 300 then
    return 429;
  end if;
  insert into public.resultados(aula_id,tentativa,apelido,acertos,total,detalhes)
    values(p_aula,p_tentativa,p_apelido,p_acertos,p_total,p_detalhes);
  return 200;
end $$;
revoke execute on function public.enviar_resultado(uuid,bigint,uuid,text,integer,integer,jsonb) from public, anon, authenticated;
grant execute on function public.enviar_resultado(uuid,bigint,uuid,text,integer,integer,jsonb) to service_role;
