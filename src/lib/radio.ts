// Rádio do comboio: aperta e fala, o áudio chega para todo o grupo do rolê.
// Cada fala vira um áudio curto no Supabase Storage (bucket `radio`) e uma linha
// em `radio_clips`; quem está no grupo recebe pela assinatura em tempo real e toca na hora.
import { useEffect, useState } from 'react';

import { ME, SAMPLE_RIDERS } from './sample-data';
import { supabase } from './supabase';

export type RadioClip = {
  id: string;
  userId: string;
  userName: string;
  /** Endereço para tocar. Nos exemplos não há áudio, só o texto. */
  url: string | null;
  durationSec: number;
  createdAt: string;
  sampleText?: string;
};

const sampleClips = (): RadioClip[] => {
  const ago = (min: number) => new Date(Date.now() - min * 60_000).toISOString();
  const name = (id: string) => SAMPLE_RIDERS.find((r) => r.id === id)?.name ?? id;
  return [
    {
      id: 's1',
      userId: 'ja',
      userName: name('ja'),
      url: null,
      durationSec: 4,
      createdAt: ago(9),
      sampleText: 'Parei pra abastecer, já colo em vocês.',
    },
    {
      id: 's2',
      userId: 'ju',
      userName: name('ju'),
      url: null,
      durationSec: 3,
      createdAt: ago(6),
      sampleText: 'Radar daqui a 2 km, segura aí.',
    },
    {
      id: 's3',
      userId: 'ra',
      userName: name('ra'),
      url: null,
      durationSec: 5,
      createdAt: ago(2),
      sampleText: 'Bora parar no mirante pra foto?',
    },
  ];
};

type Row = {
  id: string;
  user_id: string;
  storage_path: string;
  duration_sec: number;
  created_at: string;
};

async function toClip(row: Row): Promise<RadioClip> {
  const { data } = await supabase!.storage.from('radio').createSignedUrl(row.storage_path, 3600);
  return {
    id: row.id,
    userId: row.user_id,
    userName: SAMPLE_RIDERS.find((r) => r.id === row.user_id)?.name ?? 'Piloto',
    url: data?.signedUrl ?? null,
    durationSec: row.duration_sec,
    createdAt: row.created_at,
  };
}

/** Falas do grupo, da mais antiga para a mais nova. `onNew` toca as que chegam de outros pilotos. */
export function useRadioClips(groupId: string, onNew?: (c: RadioClip) => void) {
  const [clips, setClips] = useState<RadioClip[]>(() => (supabase ? [] : sampleClips()));

  useEffect(() => {
    if (!supabase || !groupId) return;
    const client = supabase;
    let alive = true;
    const since = new Date(Date.now() - 2 * 3_600_000).toISOString();
    client
      .from('radio_clips')
      .select('id, user_id, storage_path, duration_sec, created_at')
      .eq('group_id', groupId)
      .gte('created_at', since)
      .order('created_at')
      .then(async ({ data }) => {
        if (!alive || !data) return;
        setClips(await Promise.all((data as Row[]).map(toClip)));
      });
    const channel = client
      .channel(`radio-${groupId}-${Math.random().toString(36).slice(2, 10)}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'radio_clips',
          filter: `group_id=eq.${groupId}`,
        },
        async (payload) => {
          const clip = await toClip(payload.new as Row);
          if (!alive) return;
          setClips((prev) => [...prev, clip]);
          if (clip.userId !== ME.id) onNew?.(clip);
        },
      )
      .subscribe();
    return () => {
      alive = false;
      client.removeChannel(channel);
    };
    // onNew muda a cada render; a assinatura só depende do grupo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  const addLocal = (c: RadioClip) => setClips((prev) => [...prev, c]);
  return { clips, addLocal };
}

/** Envia uma fala gravada. Sem Supabase, só devolve o clipe local para tocar no próprio celular. */
export async function sendClip(groupId: string, fileUri: string, durationSec: number): Promise<RadioClip> {
  const local: RadioClip = {
    id: `local-${Date.now()}`,
    userId: ME.id,
    userName: 'Você',
    url: fileUri,
    durationSec,
    createdAt: new Date().toISOString(),
  };
  if (!supabase) return local;
  const path = `${groupId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.m4a`;
  const body = await (await fetch(fileUri)).arrayBuffer();
  const up = await supabase.storage.from('radio').upload(path, body, { contentType: 'audio/m4a' });
  if (up.error) throw new Error(up.error.message);
  const { error } = await supabase.from('radio_clips').insert({
    group_id: groupId,
    storage_path: path,
    duration_sec: Math.round(durationSec),
  });
  if (error) throw new Error(error.message);
  return local;
}
