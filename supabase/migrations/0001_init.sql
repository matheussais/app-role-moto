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
