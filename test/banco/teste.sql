insert into auth.users(id,email) values
('10000000-0000-0000-0000-000000000001','a@example.org'),
('10000000-0000-0000-0000-000000000002','b@example.org');
insert into aulas(professor_id,serie,assunto,comunidade,estado)
values ('10000000-0000-0000-0000-000000000001',1,'Teste',true,'{"correcao":{"alunos":["Exemplo"]}}');
grant select on aulas to authenticated;
set local role authenticated;
set local teste.uid = '10000000-0000-0000-0000-000000000002';
do $$ begin
  assert not exists(select from aulas), 'Acesso de outra conta';
end $$;
set local teste.uid = '10000000-0000-0000-0000-000000000001';
do $$ begin
  assert exists(select from aulas where estado ? 'correcao');
end $$;
reset role;
update aulas set titulo = 'Nova' where revisao = 0;
do $$ begin
  update aulas set titulo = 'Antiga' where revisao = 0;
  assert not found;
  assert exists (select from aulas where titulo = 'Nova' and revisao = 1);
end $$;
do $$ declare f text;
begin
  foreach f in array array['contar_aulas_turma(uuid)','concluir_etapa(uuid,timestamptz,jsonb,jsonb)','enviar_resultado(uuid,bigint,uuid,text,integer,integer,jsonb)','registrar_uso(uuid)','travar_tarefa(uuid,integer)','saude_provedores(integer)'] loop
    assert not has_function_privilege('anon',f,'execute');
    assert not has_function_privilege('authenticated',f,'execute');
    assert has_function_privilege('service_role',f,'execute');
  end loop;
end $$;
update aulas set publica=true;
do $$ declare a public.aulas; t public.tarefas; tentativa uuid := gen_random_uuid();
begin
  select * into a from aulas;
  assert enviar_resultado(a.id,a.revisao,tentativa,'Teste',1,1,'{}') = 200;
  assert enviar_resultado(a.id,a.revisao,tentativa,'Teste',1,1,'{}') = 200;
  assert (select count(*) from resultados)=1;
  insert into resultados(aula_id,apelido,acertos,total) select a.id,'Exemplo',0,1 from generate_series(1,299);
  assert enviar_resultado(a.id,a.revisao,gen_random_uuid(),'Teste',1,1,'{}') = 429;
  insert into tarefas(aula_id,professor_id,tipo) values(a.id,a.professor_id,'plano') returning * into t;
  select * into t from travar_tarefa(t.id,330);
  assert concluir_etapa(t.id,now(),'{}','{}')='expirada';
  assert concluir_etapa(t.id,t.travada_ate,'{"etapas":[],"status":"pronta"}',
    jsonb_build_object('revisao',a.revisao,'dados','{"titulo":"Gravada"}'::jsonb))='ok';
  assert exists(select from aulas where titulo='Gravada');
  assert concluir_etapa(t.id,t.travada_ate,'{}','{}')='expirada';
  assert registrar_uso(a.professor_id)=1;
  perform * from saude_provedores(30);
end $$;
select 'SUCESSO';
rollback;
