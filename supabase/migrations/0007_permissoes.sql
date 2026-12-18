-- Permissões das tabelas para o app. Projetos novos do Supabase não liberam mais
-- as tabelas criadas por SQL para os papéis do app automaticamente.
-- Quem decide o que cada pessoa vê continua sendo o RLS de cada tabela.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;

alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant select on tables to anon;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
