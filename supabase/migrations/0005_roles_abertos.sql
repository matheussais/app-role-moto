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
