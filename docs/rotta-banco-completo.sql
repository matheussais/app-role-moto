-- Rotta: banco completo. Cole tudo no SQL Editor do Supabase e clique em Run.

-- ===== 0001_init.sql =====
-- Estrutura inicial do banco (Supabase / Postgres).
-- Regra principal de privacidade: a localização ao vivo só é visível para quem
-- está em um grupo em comum. Posts são públicos.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  username text unique,
  instagram text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table public.motorcycles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  brand text not null,
  model text not null,
  year int,
  color text not null default '#e3342b',
  photo_url text,
  is_main boolean not null default true
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique default substr(md5(random()::text), 1, 8),
  created_by uuid not null references public.profiles,
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid references public.groups on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

-- Última posição de cada pessoa (uma linha por pessoa, atualizada o tempo todo).
create table public.live_positions (
  user_id uuid primary key references public.profiles on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  speed_kmh int,
  updated_at timestamptz not null default now()
);

create table public.rides (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups on delete set null,
  title text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz
);

create table public.ride_participants (
  ride_id uuid references public.rides on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  primary key (ride_id, user_id)
);

create table public.ride_points (
  id bigint generated always as identity primary key,
  ride_id uuid not null references public.rides on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  latitude double precision not null,
  longitude double precision not null,
  speed_ms real,
  recorded_at timestamptz not null
);
create index on public.ride_points (ride_id, user_id, recorded_at);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles on delete cascade,
  ride_id uuid references public.rides on delete set null,
  title text not null,
  caption text,
  distance_km real,
  moving_minutes int,
  avg_speed_kmh int,
  max_speed_kmh int,
  created_at timestamptz not null default now()
);
create index on public.posts (created_at desc);

create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  storage_path text not null,
  kind text not null check (kind in ('image', 'video')),
  position int not null default 0
);

create table public.post_tags (
  post_id uuid references public.posts on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  primary key (post_id, user_id)
);

create table public.follows (
  follower_id uuid references public.profiles on delete cascade,
  followee_id uuid references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id)
);

-- Quem divide pelo menos um grupo com a pessoa logada.
create or replace function public.shares_group_with(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from group_members a
    join group_members b on a.group_id = b.group_id
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

create or replace function public.is_group_member(g uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from group_members where group_id = g and user_id = auth.uid());
$$;

alter table public.profiles enable row level security;
alter table public.motorcycles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.live_positions enable row level security;
alter table public.rides enable row level security;
alter table public.ride_participants enable row level security;
alter table public.ride_points enable row level security;
alter table public.posts enable row level security;
alter table public.post_media enable row level security;
alter table public.post_tags enable row level security;
alter table public.follows enable row level security;

-- Perfis, motos e posts são públicos para quem está logado.
create policy "perfis visiveis" on public.profiles for select to authenticated using (true);
create policy "edita o proprio perfil" on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "motos visiveis" on public.motorcycles for select to authenticated using (true);
create policy "edita as proprias motos" on public.motorcycles for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Grupos: só membros veem. Entrar por código é feito por uma função (a fazer).
create policy "membros veem o grupo" on public.groups for select to authenticated
  using (public.is_group_member(id) or created_by = auth.uid());
create policy "cria grupo" on public.groups for insert to authenticated with check (created_by = auth.uid());
create policy "membros veem membros" on public.group_members for select to authenticated
  using (public.is_group_member(group_id));
create policy "entra ou sai do grupo" on public.group_members for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Localização ao vivo: a própria e a de quem divide grupo.
create policy "localizacao do grupo" on public.live_positions for select to authenticated
  using (user_id = auth.uid() or public.shares_group_with(user_id));
create policy "envia a propria localizacao" on public.live_positions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Rolês e trajetos: membros do grupo.
create policy "membros veem roles" on public.rides for select to authenticated
  using (group_id is null or public.is_group_member(group_id));
create policy "membros criam roles" on public.rides for insert to authenticated
  with check (group_id is null or public.is_group_member(group_id));
create policy "participantes" on public.ride_participants for select to authenticated using (true);
create policy "entra no role" on public.ride_participants for insert to authenticated
  with check (user_id = auth.uid());
create policy "pontos visiveis" on public.ride_points for select to authenticated
  using (user_id = auth.uid() or public.shares_group_with(user_id));
create policy "grava os proprios pontos" on public.ride_points for insert to authenticated
  with check (user_id = auth.uid());

-- Posts públicos (feed estilo Instagram).
create policy "posts publicos" on public.posts for select to authenticated using (true);
create policy "edita os proprios posts" on public.posts for all to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy "midias publicas" on public.post_media for select to authenticated using (true);
create policy "midias do autor" on public.post_media for all to authenticated
  using (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()))
  with check (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));
create policy "marcacoes publicas" on public.post_tags for select to authenticated using (true);
create policy "autor marca" on public.post_tags for all to authenticated
  using (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()))
  with check (exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));

create policy "seguidores visiveis" on public.follows for select to authenticated using (true);
create policy "segue e deixa de seguir" on public.follows for all to authenticated
  using (follower_id = auth.uid()) with check (follower_id = auth.uid());

-- Feed: posts de quem a pessoa segue, depois sugeridos de outras pessoas.
create or replace view public.feed_posts with (security_invoker = true) as
select p.*,
  not exists (
    select 1 from follows f where f.follower_id = auth.uid() and f.followee_id = p.author_id
  ) and p.author_id <> auth.uid() as suggested
from posts p;

-- Tempo real: o app escuta mudanças em live_positions.
alter publication supabase_realtime add table public.live_positions;

-- ===== 0002_login_e_grupos.sql =====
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

-- ===== 0003_garagem.sql =====
-- Garagem: hodômetro, FIPE e manutenções de cada moto.

alter table public.motorcycles
  add column nickname text,
  add column odometer_km int not null default 0 check (odometer_km >= 0),
  -- Última consulta à FIPE: {code, brandId, modelId, yearId, price, reference}
  add column fipe jsonb,
  -- Intervalos de manutenção que a pessoa ajustou: [{type, everyKm, everyMonths}]
  add column service_intervals jsonb;

create table public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles on delete cascade,
  type text not null check (type in (
    'oleo', 'filtro-oleo', 'relacao', 'pneu-dianteiro', 'pneu-traseiro', 'freio', 'revisao', 'outro'
  )),
  done_on date not null,
  odometer_km int not null check (odometer_km >= 0),
  cost_brl numeric(10, 2),
  shop text,
  notes text,
  created_at timestamptz not null default now()
);
create index on public.maintenance_records (motorcycle_id, done_on desc);

-- Manutenções são privadas: só o dono da moto vê e mexe.
alter table public.maintenance_records enable row level security;
create policy "dono ve e edita manutencoes" on public.maintenance_records for all to authenticated
  using (exists (select 1 from motorcycles m where m.id = motorcycle_id and m.owner_id = auth.uid()))
  with check (exists (select 1 from motorcycles m where m.id = motorcycle_id and m.owner_id = auth.uid()));

-- Rota planejada do rolê: saída, destino e a linha calculada, iguais para todo o grupo.
alter table public.rides
  add column from_label text,
  add column to_label text,
  add column planned_route jsonb, -- [{latitude, longitude}, ...]
  add column planned_distance_km real,
  add column planned_duration_min int;

-- ===== 0004_comunidade.sql =====
-- Segurança, eventos de rolê, rádio, estatísticas e comunidade.

------------------------------------------------------------------
-- Segurança: contato de emergência e alertas de queda
------------------------------------------------------------------
-- {name, phone}. Só o próprio usuário lê (a política de perfis é pública,
-- então guardamos numa tabela separada e privada).
create table public.emergency_contacts (
  user_id uuid primary key references public.profiles on delete cascade,
  name text not null,
  phone text not null,
  updated_at timestamptz not null default now()
);
alter table public.emergency_contacts enable row level security;
create policy "so o dono" on public.emergency_contacts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Compatibilidade com o app: gravar em profiles.emergency_contact vai para a tabela privada.
alter table public.profiles add column emergency_contact jsonb;
create or replace function public.move_emergency_contact()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.emergency_contact is not null then
    insert into emergency_contacts (user_id, name, phone)
    values (new.id, new.emergency_contact->>'name', new.emergency_contact->>'phone')
    on conflict (user_id) do update set name = excluded.name, phone = excluded.phone, updated_at = now();
    new.emergency_contact := null;
  end if;
  return new;
end;
$$;
create trigger profiles_emergency_contact before update of emergency_contact on public.profiles
  for each row execute function public.move_emergency_contact();

create table public.crash_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
alter table public.crash_alerts enable row level security;
create policy "cria o proprio alerta" on public.crash_alerts for insert to authenticated
  with check (user_id = auth.uid());
create policy "grupo ve alertas" on public.crash_alerts for select to authenticated
  using (user_id = auth.uid() or public.shares_group_with(user_id));
alter publication supabase_realtime add table public.crash_alerts;

-- Ponto de encontro/parada do rolê: {latitude, longitude, name, kind}
alter table public.rides add column meeting_point jsonb;

------------------------------------------------------------------
-- Eventos de rolê: rota + data + convite + lista de presença.
-- Cada evento tem um grupo ao vivo; quem responde "vou" entra nele.
------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) >= 2),
  description text not null default '',
  starts_at timestamptz not null,
  meeting_place text not null,
  from_label text not null,
  to_label text not null,
  distance_km numeric not null,
  duration_min int not null,
  curves_per_km int,
  route jsonb not null,
  visibility text not null default 'convidados' check (visibility in ('publico', 'convidados')),
  group_id uuid not null references public.groups on delete cascade,
  club_id uuid,
  created_by uuid not null references public.profiles default auth.uid(),
  created_at timestamptz not null default now()
);
create index events_starts_at on public.events (starts_at);

create table public.event_rsvps (
  event_id uuid references public.events on delete cascade,
  user_id uuid references public.profiles on delete cascade default auth.uid(),
  status text not null check (status in ('vou', 'talvez', 'nao_vou')),
  answered_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

alter table public.events enable row level security;
alter table public.event_rsvps enable row level security;
create policy "eventos abertos ou do meu grupo" on public.events for select to authenticated
  using (visibility = 'publico' or public.is_group_member(group_id));
create policy "organizador edita" on public.events for update to authenticated
  using (created_by = auth.uid());
create policy "organizador apaga" on public.events for delete to authenticated
  using (created_by = auth.uid());
create policy "presencas visiveis" on public.event_rsvps for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id
                 and (e.visibility = 'publico' or public.is_group_member(e.group_id))));

-- Cria o evento, o grupo ao vivo dele e confirma o organizador.
create or replace function public.create_event(
  p_title text, p_description text, p_starts_at timestamptz, p_meeting_place text,
  p_from_label text, p_to_label text, p_distance_km numeric, p_duration_min int,
  p_curves_per_km int, p_route jsonb, p_visibility text
) returns json language plpgsql security definer set search_path = public as $$
declare
  g groups;
  ev events;
begin
  if auth.uid() is null then raise exception 'precisa estar logado'; end if;
  insert into groups (name, created_by) values (trim(p_title), auth.uid()) returning * into g;
  insert into group_members (group_id, user_id, role) values (g.id, auth.uid(), 'admin');
  insert into events (title, description, starts_at, meeting_place, from_label, to_label,
                      distance_km, duration_min, curves_per_km, route, visibility, group_id, created_by)
  values (trim(p_title), coalesce(p_description, ''), p_starts_at, p_meeting_place, p_from_label, p_to_label,
          p_distance_km, p_duration_min, p_curves_per_km, p_route, p_visibility, g.id, auth.uid())
  returning * into ev;
  insert into event_rsvps (event_id, user_id, status) values (ev.id, auth.uid(), 'vou');
  return json_build_object('id', ev.id, 'group_id', g.id, 'invite_code', g.invite_code);
end;
$$;

-- Responde ao convite. "Vou" coloca no grupo ao vivo; "não vou" tira (menos o organizador).
create or replace function public.answer_event(p_event_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public as $$
declare
  ev events;
begin
  if auth.uid() is null then raise exception 'precisa estar logado'; end if;
  select * into ev from events where id = p_event_id;
  if not found then raise exception 'evento não existe'; end if;
  if ev.visibility = 'convidados' and not public.is_group_member(ev.group_id) then
    raise exception 'esse evento é só para convidados';
  end if;
  insert into event_rsvps (event_id, user_id, status) values (p_event_id, auth.uid(), p_status)
  on conflict (event_id, user_id) do update set status = excluded.status, answered_at = now();
  if p_status = 'vou' then
    insert into group_members (group_id, user_id) values (ev.group_id, auth.uid()) on conflict do nothing;
  elsif ev.created_by <> auth.uid() then
    delete from group_members where group_id = ev.group_id and user_id = auth.uid();
  end if;
end;
$$;

-- Quem entra pelo link do convite de um evento já fica como "talvez" na lista.
create or replace function public.rsvp_on_join()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into event_rsvps (event_id, user_id, status)
  select e.id, new.user_id, 'talvez' from events e where e.group_id = new.group_id
  on conflict do nothing;
  return new;
end;
$$;
create trigger group_members_event_rsvp after insert on public.group_members
  for each row execute function public.rsvp_on_join();

------------------------------------------------------------------
-- Rádio do comboio: áudios curtos no bucket privado `radio`.
------------------------------------------------------------------
create table public.radio_clips (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade default auth.uid(),
  storage_path text not null,
  duration_sec int not null check (duration_sec between 1 and 120),
  created_at timestamptz not null default now()
);
alter table public.radio_clips enable row level security;
create policy "grupo ouve" on public.radio_clips for select to authenticated using (public.is_group_member(group_id));
create policy "membro fala" on public.radio_clips for insert to authenticated
  with check (user_id = auth.uid() and public.is_group_member(group_id));
alter publication supabase_realtime add table public.radio_clips;

insert into storage.buckets (id, name, public) values ('radio', 'radio', false) on conflict do nothing;
-- Caminho do arquivo: <group_id>/<arquivo>.m4a
create policy "radio: membro envia" on storage.objects for insert to authenticated
  with check (bucket_id = 'radio' and public.is_group_member(((storage.foldername(name))[1])::uuid));
create policy "radio: membro ouve" on storage.objects for select to authenticated
  using (bucket_id = 'radio' and public.is_group_member(((storage.foldername(name))[1])::uuid));

------------------------------------------------------------------
-- Estatísticas da moto: abastecimentos
------------------------------------------------------------------
create table public.fuel_logs (
  id uuid primary key default gen_random_uuid(),
  motorcycle_id uuid not null references public.motorcycles on delete cascade,
  date date not null default current_date,
  odometer_km int not null check (odometer_km >= 0),
  liters numeric not null check (liters > 0),
  total_brl numeric not null check (total_brl >= 0),
  full_tank boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.fuel_logs enable row level security;
create policy "dono ve e edita abastecimentos" on public.fuel_logs for all to authenticated
  using (exists (select 1 from public.motorcycles m where m.id = motorcycle_id and m.owner_id = auth.uid()))
  with check (exists (select 1 from public.motorcycles m where m.id = motorcycle_id and m.owner_id = auth.uid()));

------------------------------------------------------------------
-- Comunidade: oficinas, marketplace e moto clubes
------------------------------------------------------------------
create table public.workshops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null,
  address text not null default '',
  phone text not null default '',
  specialties text[] not null default '{}',
  created_by uuid not null references public.profiles default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.workshop_reviews (
  workshop_id uuid references public.workshops on delete cascade,
  user_id uuid references public.profiles on delete cascade default auth.uid(),
  stars int not null check (stars between 1 and 5),
  text text not null default '',
  created_at timestamptz not null default now(),
  primary key (workshop_id, user_id)
);
alter table public.workshops enable row level security;
alter table public.workshop_reviews enable row level security;
create policy "oficinas publicas" on public.workshops for select to authenticated using (true);
create policy "indica oficina" on public.workshops for insert to authenticated with check (created_by = auth.uid());
create policy "avaliacoes publicas" on public.workshop_reviews for select to authenticated using (true);
create policy "avalia uma vez" on public.workshop_reviews for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create table public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles on delete cascade default auth.uid(),
  title text not null,
  category text not null check (category in ('pecas', 'equipamentos', 'acessorios')),
  price_brl numeric not null check (price_brl > 0),
  condition text not null check (condition in ('novo', 'usado')),
  city text not null,
  seller_phone text not null,
  description text not null default '',
  fits text,
  sold boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.listings enable row level security;
create policy "anuncios publicos" on public.listings for select to authenticated using (not sold or seller_id = auth.uid());
create policy "vendedor edita" on public.listings for all to authenticated
  using (seller_id = auth.uid()) with check (seller_id = auth.uid());

create table public.clubs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  city text not null,
  description text not null default '',
  founded int,
  color text not null default '#e3342b',
  open_to_join boolean not null default true,
  created_by uuid not null references public.profiles default auth.uid(),
  created_at timestamptz not null default now()
);
create table public.club_members (
  club_id uuid references public.clubs on delete cascade,
  user_id uuid references public.profiles on delete cascade default auth.uid(),
  role text not null default 'member' check (role in ('admin', 'member')),
  status text not null default 'pendente' check (status in ('pendente', 'membro')),
  joined_at timestamptz not null default now(),
  primary key (club_id, user_id)
);
alter table public.events add constraint events_club_fk foreign key (club_id) references public.clubs on delete set null;
alter table public.clubs enable row level security;
alter table public.club_members enable row level security;

create or replace function public.is_club_admin(c uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from club_members where club_id = c and user_id = auth.uid()
                 and role = 'admin' and status = 'membro');
$$;

create policy "clubes publicos" on public.clubs for select to authenticated using (true);
create policy "cria clube" on public.clubs for insert to authenticated with check (created_by = auth.uid());
create policy "admin edita clube" on public.clubs for update to authenticated using (public.is_club_admin(id));
create policy "membros publicos" on public.club_members for select to authenticated using (true);
create policy "pede para entrar" on public.club_members for insert to authenticated
  with check (user_id = auth.uid() and status = 'pendente' and role = 'member');
create policy "admin aprova" on public.club_members for update to authenticated using (public.is_club_admin(club_id));
create policy "sai do clube" on public.club_members for delete to authenticated
  using (user_id = auth.uid() or public.is_club_admin(club_id));

-- Quem cria o clube vira admin.
create or replace function public.club_creator_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into club_members (club_id, user_id, role, status) values (new.id, new.created_by, 'admin', 'membro');
  return new;
end;
$$;
create trigger clubs_creator_admin after insert on public.clubs
  for each row execute function public.club_creator_admin();

-- ===== 0005_roles_abertos.sql =====
-- Rolês abertos: qualquer motociclista perto vê o evento e pede para ir.
-- O organizador aprova (ou não exige aprovação). Foco em fazer amizade.

alter table public.events
  add column require_approval boolean not null default true,
  add column city text not null default '',
  -- Saída do rolê, para buscar "perto de mim" sem ler a rota inteira.
  add column start_lat double precision,
  add column start_lon double precision;

update public.events
set start_lat = (route->0->>'latitude')::double precision,
    start_lon = (route->0->>'longitude')::double precision;

create index events_open_start on public.events (start_lat, start_lon) where visibility = 'publico';

alter table public.event_rsvps drop constraint event_rsvps_status_check;
alter table public.event_rsvps add constraint event_rsvps_status_check
  check (status in ('vou', 'talvez', 'nao_vou', 'pedido'));

drop function public.create_event(text, text, timestamptz, text, text, text, numeric, int, int, jsonb, text);

create or replace function public.create_event(
  p_title text, p_description text, p_starts_at timestamptz, p_meeting_place text,
  p_from_label text, p_to_label text, p_distance_km numeric, p_duration_min int,
  p_curves_per_km int, p_route jsonb, p_visibility text,
  p_require_approval boolean default true, p_city text default ''
) returns json language plpgsql security definer set search_path = public as $$
declare
  g groups;
  ev events;
begin
  if auth.uid() is null then raise exception 'precisa estar logado'; end if;
  insert into groups (name, created_by) values (trim(p_title), auth.uid()) returning * into g;
  insert into group_members (group_id, user_id, role) values (g.id, auth.uid(), 'admin');
  insert into events (title, description, starts_at, meeting_place, from_label, to_label,
                      distance_km, duration_min, curves_per_km, route, visibility, group_id, created_by,
                      require_approval, city, start_lat, start_lon)
  values (trim(p_title), coalesce(p_description, ''), p_starts_at, p_meeting_place, p_from_label, p_to_label,
          p_distance_km, p_duration_min, p_curves_per_km, p_route, p_visibility, g.id, auth.uid(),
          p_visibility = 'publico' and p_require_approval, coalesce(p_city, ''),
          (p_route->0->>'latitude')::double precision, (p_route->0->>'longitude')::double precision)
  returning * into ev;
  insert into event_rsvps (event_id, user_id, status) values (ev.id, auth.uid(), 'vou');
  return json_build_object('id', ev.id, 'group_id', g.id, 'invite_code', g.invite_code);
end;
$$;

-- Responde ao evento e devolve o status que ficou.
-- Num rolê aberto com aprovação, "vou" de quem não está no grupo vira "pedido".
drop function public.answer_event(uuid, text);
create or replace function public.answer_event(p_event_id uuid, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare
  ev events;
  final text := p_status;
  member boolean;
begin
  if auth.uid() is null then raise exception 'precisa estar logado'; end if;
  if p_status not in ('vou', 'talvez', 'nao_vou') then raise exception 'resposta inválida'; end if;
  select * into ev from events where id = p_event_id;
  if not found then raise exception 'evento não existe'; end if;
  member := public.is_group_member(ev.group_id);
  if ev.visibility = 'convidados' and not member then
    raise exception 'esse evento é só para convidados';
  end if;
  if p_status = 'vou' and ev.require_approval and not member then
    final := 'pedido';
  end if;
  insert into event_rsvps (event_id, user_id, status) values (p_event_id, auth.uid(), final)
  on conflict (event_id, user_id) do update set status = excluded.status, answered_at = now();
  if final = 'vou' then
    insert into group_members (group_id, user_id) values (ev.group_id, auth.uid()) on conflict do nothing;
  elsif final = 'nao_vou' and ev.created_by <> auth.uid() then
    delete from group_members where group_id = ev.group_id and user_id = auth.uid();
  end if;
  return final;
end;
$$;

-- O organizador aceita (entra no grupo ao vivo) ou recusa um pedido.
create or replace function public.decide_event_request(p_event_id uuid, p_user_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  ev events;
begin
  select * into ev from events where id = p_event_id;
  if not found or ev.created_by <> auth.uid() then
    raise exception 'só o organizador responde aos pedidos';
  end if;
  if p_accept then
    update event_rsvps set status = 'vou', answered_at = now()
    where event_id = p_event_id and user_id = p_user_id and status = 'pedido';
    if found then
      insert into group_members (group_id, user_id) values (ev.group_id, p_user_id) on conflict do nothing;
    end if;
  else
    delete from event_rsvps where event_id = p_event_id and user_id = p_user_id and status = 'pedido';
  end if;
end;
$$;

-- Rolês abertos que saem a até `radius_km` de um ponto, do mais próximo no tempo.
create or replace function public.open_events_nearby(lat double precision, lon double precision, radius_km double precision default 60)
returns setof public.events language sql stable security invoker set search_path = public as $$
  select * from events
  where visibility = 'publico'
    and starts_at > now() - interval '1 hour'
    and start_lat is not null
    and 2 * 6371 * asin(sqrt(
          power(sin(radians(start_lat - lat) / 2), 2) +
          cos(radians(lat)) * cos(radians(start_lat)) * power(sin(radians(start_lon - lon) / 2), 2)
        )) <= radius_km
  order by starts_at
  limit 50;
$$;

-- ===== 0006_categoria.sql =====
-- Categoria (esporte) de quem usa o app, do grupo e do evento.
-- A pessoa escolhe no cadastro; o app mostra as funções certas para ela.
-- Moto continua sendo o padrão.

create type public.sport as enum ('moto', 'trilha', 'bike', 'mtb', '4x4', 'carro', 'caminhada', 'corrida');

alter table public.profiles add column sport public.sport;
alter table public.groups add column sport public.sport not null default 'moto';
alter table public.events add column sport public.sport not null default 'moto';

create index events_sport_idx on public.events (sport, starts_at);

-- ===== 0007_permissoes.sql =====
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

-- ===== 0008_publicar.sql =====
-- Publicar rolê de verdade: trajeto no post e fotos no Storage.

-- Trajeto do rolê para desenhar o mapa no post: [[lat, lon], ...]
alter table public.posts add column if not exists route jsonb;

-- A view do feed lista as colunas na hora em que é criada: recria com a coluna nova.
drop view if exists public.feed_posts;
create view public.feed_posts with (security_invoker = true) as
select p.*,
  not exists (
    select 1 from follows f where f.follower_id = auth.uid() and f.followee_id = p.author_id
  ) and p.author_id <> auth.uid() as suggested
from posts p;
grant select on public.feed_posts to authenticated;

-- Fotos dos posts: bucket público (o feed é público). Cada pessoa só grava na
-- própria pasta: posts/<id da pessoa>/...
insert into storage.buckets (id, name, public) values ('posts', 'posts', true) on conflict (id) do nothing;

drop policy if exists "fotos dos posts: envia na propria pasta" on storage.objects;
create policy "fotos dos posts: envia na propria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'posts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos dos posts: apaga as proprias" on storage.objects;
create policy "fotos dos posts: apaga as proprias" on storage.objects for delete to authenticated
  using (bucket_id = 'posts' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotos dos posts: publicas" on storage.objects;
create policy "fotos dos posts: publicas" on storage.objects for select
  using (bucket_id = 'posts');
