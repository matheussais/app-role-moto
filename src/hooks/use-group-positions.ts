import { useEffect, useState } from 'react';

import { getRidePlan } from '@/lib/ride-plan';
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

const demoPositions = (progress: number, ids: string[]) =>
  sampleLivePositions(progress, getRidePlan().points).filter((p) => ids.includes(p.userId));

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
    supabase ? [] : demoPositions(DEMO_START, memberIds),
  );
  const membersKey = memberIds.join(',');

  useEffect(() => {
    const ids = membersKey.split(',').filter(Boolean);
    if (!supabase) {
      // Modo demonstração: o grupo segue a rota planejada.
      let progress = DEMO_START;
      const id = setInterval(() => {
        progress = Math.min(0.95, progress + 0.004);
        setPositions(demoPositions(progress, ids));
      }, 1_000);
      return () => clearInterval(id);
    }

    if (!groupId || !ids.length) return;
    const client = supabase;
    let alive = true;

    client
      .from('live_positions')
      .select('*')
      .in('user_id', ids)
      .then(({ data }) => {
        if (alive && data) setPositions((data as Row[]).map(toPosition));
      });

    // Nome único por tela: o mapa do grupo e o modo pilotagem assinam o mesmo grupo ao
    // mesmo tempo, e o Supabase não deixa reaproveitar um canal já assinado.
    const channel = client
      .channel(`group-${groupId}-${Math.random().toString(36).slice(2, 10)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'live_positions' }, (payload) => {
        const row = payload.new as Row;
        if (!row?.user_id || !ids.includes(row.user_id)) return;
        setPositions((prev) => [...prev.filter((p) => p.userId !== row.user_id), toPosition(row)]);
      })
      .subscribe();

    return () => {
      alive = false;
      client.removeChannel(channel);
    };
  }, [groupId, membersKey]);

  return groupId ? positions : [];
}
