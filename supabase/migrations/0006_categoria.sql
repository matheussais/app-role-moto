-- Categoria (esporte) de quem usa o app, do grupo e do evento.
-- A pessoa escolhe no cadastro; o app mostra as funções certas para ela.
-- Moto continua sendo o padrão.

create type public.sport as enum ('moto', 'trilha', 'bike', 'mtb', '4x4', 'carro', 'caminhada', 'corrida');

alter table public.profiles add column sport public.sport;
alter table public.groups add column sport public.sport not null default 'moto';
alter table public.events add column sport public.sport not null default 'moto';

create index events_sport_idx on public.events (sport, starts_at);
