import { useEffect, useState } from 'react';

import { listMyGroups } from '@/lib/groups';
import { planRiders, useRidePlan } from '@/lib/ride-plan';
import { supabase } from '@/lib/supabase';
import type { Rider } from '@/lib/types';

const PALETTE = ['#2a9d3a', '#2F7DE1', '#18A957', '#8A4FD8', '#E08A00', '#E5372B', '#0FA3B1', '#C2185B'];

export type ActiveGroup = {
  /** null quando a pessoa ainda não está em nenhum grupo. */
  groupId: string | null;
  name: string;
  riders: Rider[];
  loading: boolean;
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';

type MemberRow = {
  user_id: string;
  profiles: {
    name: string;
    avatar_url: string | null;
    motorcycles: { brand: string; model: string; year: number | null; color: string; is_main: boolean }[];
  } | null;
};

async function loadMembers(groupId: string): Promise<Rider[]> {
  const { data, error } = await supabase!
    .from('group_members')
    .select('user_id, profiles(name, avatar_url, motorcycles(brand, model, year, color, is_main))')
    .eq('group_id', groupId);
  if (error) throw error;
  return ((data ?? []) as unknown as MemberRow[]).map((m, i) => {
    const p = m.profiles;
    const bike = p?.motorcycles.find((b) => b.is_main) ?? p?.motorcycles[0];
    const name = p?.name ?? 'Piloto';
    return {
      id: m.user_id,
      name,
      initials: initialsOf(name),
      color: bike?.color ?? PALETTE[i % PALETTE.length],
      bike: bike ? `${bike.brand} ${bike.model}${bike.year ? ` ${bike.year}` : ''}` : 'Moto não cadastrada',
      photoUrl: p?.avatar_url,
    };
  });
}

/**
 * Grupo que aparece no mapa. No modo demonstração é o grupo de exemplo; com o
 * Supabase, é o grupo do rolê planejado ou, se não houver, o primeiro grupo da pessoa.
 */
export function useActiveGroup(): ActiveGroup {
  const plan = useRidePlan();
  const [state, setState] = useState<ActiveGroup>(() =>
    supabase
      ? { groupId: null, name: '', riders: [], loading: true }
      : {
          groupId: plan.groupId ?? 'bonde-da-serra',
          name: plan.groupName ?? 'Bonde da Serra',
          riders: planRiders(plan),
          loading: false,
        },
  );
  const planGroupId = plan.groupId;

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    (async () => {
      try {
        const groups = await listMyGroups();
        const g = groups.find((x) => x.id === planGroupId) ?? groups[0];
        if (!g) {
          if (alive) setState({ groupId: null, name: '', riders: [], loading: false });
          return;
        }
        const riders = await loadMembers(g.id);
        if (alive) setState({ groupId: g.id, name: g.name, riders, loading: false });
      } catch {
        if (alive) setState((s) => ({ ...s, loading: false }));
      }
    })();
    return () => {
      alive = false;
    };
  }, [planGroupId]);

  return state;
}
