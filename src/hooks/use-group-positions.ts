import { useEffect, useState } from 'react';

import { sampleLivePositions } from '@/lib/sample-data';
import { supabase } from '@/lib/supabase';
import type { LivePosition } from '@/lib/types';

type Row = {
  user_id: string;
  latitude: number;
  longitude: number;
  speed_kmh: number | null;
  updated_at: string;
};

const DEMO_START = 0.2;

const toPosition = (r: Row): LivePosition => ({
  userId: r.user_id,
  latitude: r.latitude,
  longitude: r.longitude,
  speedKmh: r.speed_kmh,
  updatedAt: r.updated_at,
});

/**
 * Posições ao vivo dos membros de um grupo.
 * As regras do banco (RLS) só deixam ver quem está em um grupo em comum,
 * então a assinatura em tempo real já chega filtrada.
 */
export function useGroupPositions(groupId: string, memberIds: string[]) {
  const [positions, setPositions] = useState<LivePosition[]>(() =>
    supabase ? [] : sampleLivePositions(DEMO_START),
  );
  const membersKey = memberIds.join(',');

  useEffect(() => {
    if (!supabase) {
      // Modo demonstração: o grupo anda pela Estrada da Graciosa.
      let progress = DEMO_START;
      const id = setInterval(() => {
        progress = Math.min(0.95, progress + 0.004);
        setPositions(sampleLivePositions(progress));
      }, 1_000);
      return () => clearInterval(id);
    }

    const client = supabase;
    const ids = membersKey.split(',').filter(Boolean);
    let alive = true;

    client
      .from('live_positions')
      .select('*')
      .in('user_id', ids)
      .then(({ data }) => {
        if (alive && data) setPositions((data as Row[]).map(toPosition));
      });

    const channel = client
      .channel(`group-${groupId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'live_positions' },
        (payload) => {
          const row = payload.new as Row;
          if (!row?.user_id || !ids.includes(row.user_id)) return;
          setPositions((prev) => [...prev.filter((p) => p.userId !== row.user_id), toPosition(row)]);
        },
      )
      .subscribe();

    return () => {
      alive = false;
      client.removeChannel(channel);
    };
  }, [groupId, membersKey]);

  return positions;
}
