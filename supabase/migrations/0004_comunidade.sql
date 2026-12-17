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
