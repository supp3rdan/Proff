-- Proff: o limite diário de pedidos à IA vira à meia-noite de Manaus (America/Manaus), não à de UTC.
-- Idempotente (create or replace). Rodar depois de 20261211000001_bncc_completa.sql.
-- O servidor calcula o mesmo dia em lib/db.js (diaDeHoje) para mostrar quantos pedidos restam.

create or replace function public.registrar_uso(p_professor uuid)
returns integer language sql security definer set search_path = public as $$
  insert into public.uso_diario (professor_id, dia, chamadas)
  values (p_professor, (now() at time zone 'America/Manaus')::date, 1)
  on conflict (professor_id, dia) do update set chamadas = public.uso_diario.chamadas + 1
  returning chamadas;
$$;
