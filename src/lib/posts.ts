// Posts do feed: publicar (fotos no Storage + post + marcações) e carregar o feed.
// No modo demonstração, o feed usa os posts de exemplo.
import { useCallback, useEffect, useState } from 'react';

import { SAMPLE_POSTS } from './sample-data';
import { supabase } from './supabase';
import type { Post, Rider, RideStats } from './types';

const PALETTE = ['#2a9d3a', '#2F7DE1', '#18A957', '#8A4FD8', '#E08A00', '#E5372B', '#0FA3B1', '#C2185B'];

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';

const colorOf = (id: string) => PALETTE[[...id].reduce((s, c) => s + c.charCodeAt(0), 0) % PALETTE.length];

type ProfileRow = { id: string; name: string; avatar_url: string | null } | null;

const toRider = (p: ProfileRow): Rider => ({
  id: p?.id ?? '?',
  name: p?.name ?? 'Piloto',
  initials: initialsOf(p?.name ?? 'Piloto'),
  color: colorOf(p?.id ?? '?'),
  bike: '',
  photoUrl: p?.avatar_url,
});

export type NewPost = {
  title: string;
  caption: string;
  stats: RideStats | null;
  /** Trajeto: [[lat, lon], ...] */
  route: [number, number][];
  photos: { uri: string; mimeType?: string | null }[];
  taggedIds: string[];
};

/** Sobe as fotos, cria o post e marca a galera. */
export async function createPost(input: NewPost): Promise<void> {
  if (!supabase) throw new Error('No modo demonstração não dá para publicar.');
  const client = supabase;
  const { data: auth } = await client.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) throw new Error('Entre na sua conta primeiro.');

  const { data: post, error } = await client
    .from('posts')
    .insert({
      author_id: uid,
      title: input.title.trim() || 'Rolê',
      caption: input.caption.trim() || null,
      distance_km: input.stats?.distanceKm ?? null,
      moving_minutes: input.stats?.movingMinutes ?? null,
      avg_speed_kmh: input.stats?.avgSpeedKmh ?? null,
      max_speed_kmh: input.stats?.maxSpeedKmh ?? null,
      route: input.route.length > 1 ? input.route : null,
    })
    .select('id')
    .single();
  if (error) throw new Error(error.message);

  try {
    for (const [i, photo] of input.photos.entries()) {
      const type = photo.mimeType ?? 'image/jpeg';
      const ext = type.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
      const path = `${uid}/${post.id}/${i}.${ext}`;
      const body = await (await fetch(photo.uri)).arrayBuffer();
      const up = await client.storage.from('posts').upload(path, body, { contentType: type, upsert: true });
      if (up.error) throw new Error(up.error.message);
      const media = await client
        .from('post_media')
        .insert({ post_id: post.id, storage_path: path, kind: 'image', position: i });
      if (media.error) throw new Error(media.error.message);
    }
    if (input.taggedIds.length) {
      const tags = await client
        .from('post_tags')
        .insert(input.taggedIds.map((user_id) => ({ post_id: post.id, user_id })));
      if (tags.error) throw new Error(tags.error.message);
    }
  } catch (e) {
    // Não deixa post pela metade no feed.
    await client.from('posts').delete().eq('id', post.id);
    throw e;
  }
}

type FeedRow = {
  id: string;
  title: string;
  caption: string | null;
  created_at: string;
  distance_km: number | null;
  moving_minutes: number | null;
  avg_speed_kmh: number | null;
  max_speed_kmh: number | null;
  route: [number, number][] | null;
  suggested: boolean;
  author: ProfileRow;
  post_media: { storage_path: string; position: number }[];
  post_tags: { profiles: ProfileRow }[];
};

async function loadFeed(): Promise<Post[]> {
  const client = supabase!;
  const { data, error } = await client
    .from('feed_posts')
    .select(
      'id, title, caption, created_at, distance_km, moving_minutes, avg_speed_kmh, max_speed_kmh, route, suggested,' +
        ' author:profiles!author_id(id, name, avatar_url),' +
        ' post_media(storage_path, position),' +
        ' post_tags(profiles(id, name, avatar_url))',
    )
    .order('suggested')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as FeedRow[]).map((r) => ({
    id: r.id,
    author: toRider(r.author),
    title: r.title,
    caption: r.caption ?? '',
    createdAt: r.created_at,
    stats: {
      distanceKm: r.distance_km ?? 0,
      movingMinutes: r.moving_minutes ?? 0,
      avgSpeedKmh: r.avg_speed_kmh ?? 0,
      maxSpeedKmh: r.max_speed_kmh ?? 0,
    },
    route: (r.route ?? []).map(([latitude, longitude]) => ({ latitude, longitude, timestamp: 0 })),
    mediaUris: [...r.post_media]
      .sort((a, b) => a.position - b.position)
      .map((m) => client.storage.from('posts').getPublicUrl(m.storage_path).data.publicUrl),
    tagged: r.post_tags.map((t) => toRider(t.profiles)),
    suggested: r.suggested,
  }));
}

/** Feed: posts de quem a pessoa segue primeiro, depois sugeridos. */
export function useFeed() {
  const [posts, setPosts] = useState<Post[]>(() => (supabase ? [] : SAMPLE_POSTS));
  const [loading, setLoading] = useState(!!supabase);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    if (!supabase) return;
    loadFeed()
      .then((p) => {
        setPosts(p);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(reload, [reload]);
  return { posts, loading, error, reload };
}
