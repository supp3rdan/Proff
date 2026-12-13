-- Pré-condição: drenar tarefas duplicadas antes de instalar os índices.
create unique index if not exists tarefa_unica_aula on public.tarefas(aula_id,tipo)
  where status in ('pendente','rodando');
create unique index if not exists tarefa_unica_sequencia on public.tarefas(sequencia_id,tipo)
  where status in ('pendente','rodando');

-- O vencimento retornado pela aquisição atômica identifica a posse daquela etapa.
-- A gravação do conteúdo, do banco de questões e da etapa é uma transação.
create or replace function public.concluir_etapa(p_id uuid, p_posse timestamptz, p_fim jsonb, p_efeito jsonb)
returns text language plpgsql set search_path = pg_catalog as $$
declare
  t public.tarefas;
  dados jsonb := p_efeito->'dados';
begin
  select * into t from public.tarefas
    where id=p_id and status='rodando' and travada_ate=p_posse for update;
  if not found or p_posse <= clock_timestamp() then return 'expirada'; end if;
  if dados is not null and t.aula_id is not null then
    update public.aulas set estado=coalesce(dados->'estado',estado), titulo=coalesce(dados->>'titulo',titulo)
      where id=t.aula_id and professor_id=t.professor_id and revisao=(p_efeito->>'revisao')::bigint;
    if not found then return 'conflito'; end if;
    insert into public.questoes(professor_id,aula_id,serie,assunto,tipo,etapa,materia,habilidades,nivel,enunciado,alternativas,resposta,resolucao)
      select t.professor_id,t.aula_id,q.serie,q.assunto,q.tipo,q.etapa,q.materia,q.habilidades,q.nivel,q.enunciado,q.alternativas,q.resposta,q.resolucao
      from jsonb_populate_recordset(null::public.questoes,coalesce(p_efeito->'questoes','[]')) q;
  elsif dados is not null and t.sequencia_id is not null then
    update public.sequencias set titulo=coalesce(dados->>'titulo',titulo),
      itens=coalesce(dados->'itens',itens), detalhes=coalesce(dados->'detalhes',detalhes)
      where id=t.sequencia_id and professor_id=t.professor_id
        and detalhes=p_efeito->'detalhes' and itens=p_efeito->'itens';
    if not found then return 'conflito'; end if;
  end if;
  update public.tarefas set etapas=p_fim->'etapas', status=coalesce(p_fim->>'status','rodando'),
    erro=p_fim->>'erro', travada_ate=null where id=t.id;
  return 'ok';
end $$;
revoke execute on function public.concluir_etapa(uuid,timestamptz,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.concluir_etapa(uuid,timestamptz,jsonb,jsonb) to service_role;
