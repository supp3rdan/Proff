-- Somente em PostgreSQL descartável, sem Supabase.
begin;
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$select current_setting('teste.uid')::uuid$$;
