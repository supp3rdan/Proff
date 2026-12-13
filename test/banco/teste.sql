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
  foreach f in array array['registrar_uso(uuid)','travar_tarefa(uuid,integer)','saude_provedores(integer)'] loop
    assert not has_function_privilege('anon',f,'execute');
    assert not has_function_privilege('authenticated',f,'execute');
    assert has_function_privilege('service_role',f,'execute');
  end loop;
end $$;
select 'SUCESSO';
rollback;
