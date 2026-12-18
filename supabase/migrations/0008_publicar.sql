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
