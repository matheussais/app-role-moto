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
