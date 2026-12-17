-- Login e grupos: perfil criado no cadastro, criar grupo e entrar por código.

-- Cria o perfil assim que a pessoa entra pela primeira vez.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1), 'Piloto')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Código de convite curto e fácil de digitar (sem 0, O, 1, I).
create or replace function public.new_invite_code()
returns text language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6);
$$;

alter table public.groups alter column invite_code set default public.new_invite_code();

-- Cria o grupo e coloca quem criou como administrador, numa transação só.
create or replace function public.create_group(group_name text)
returns public.groups language plpgsql security definer set search_path = public as $$
declare
  g groups;
begin
  if auth.uid() is null then
    raise exception 'precisa estar logado';
  end if;
  if length(trim(group_name)) < 2 then
    raise exception 'nome do grupo muito curto';
  end if;
  insert into groups (name, created_by) values (trim(group_name), auth.uid()) returning * into g;
  insert into group_members (group_id, user_id, role) values (g.id, auth.uid(), 'admin');
  return g;
end;
$$;

-- Entra no grupo pelo código do convite. Retorna o grupo, ou erro se o código não existe.
create or replace function public.join_group_by_code(code text)
returns public.groups language plpgsql security definer set search_path = public as $$
declare
  g groups;
begin
  if auth.uid() is null then
    raise exception 'precisa estar logado';
  end if;
  select * into g from groups where invite_code = upper(trim(code));
  if not found then
    raise exception 'convite inválido';
  end if;
  insert into group_members (group_id, user_id) values (g.id, auth.uid())
  on conflict do nothing;
  return g;
end;
$$;

-- Só o administrador gera um código novo (por exemplo, se o convite vazou).
create or replace function public.reset_invite_code(target_group uuid)
returns text language plpgsql security definer set search_path = public as $$
declare
  c text := public.new_invite_code();
begin
  if not exists (
    select 1 from group_members where group_id = target_group and user_id = auth.uid() and role = 'admin'
  ) then
    raise exception 'só o administrador pode trocar o convite';
  end if;
  update groups set invite_code = c where id = target_group;
  return c;
end;
$$;

revoke execute on function public.create_group(text) from anon;
revoke execute on function public.join_group_by_code(text) from anon;
revoke execute on function public.reset_invite_code(uuid) from anon;

-- A política antiga deixava qualquer um se inserir em qualquer grupo direto na tabela.
-- Agora só se entra pela função acima; direto na tabela, só dá para sair.
drop policy if exists "entra ou sai do grupo" on public.group_members;
create policy "sai do grupo" on public.group_members for delete to authenticated
  using (user_id = auth.uid());
