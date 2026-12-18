// Rolê planejado do grupo: rota, ponto de encontro e o que há no caminho.
// No modo demonstração fica só na memória; com Supabase, vai para a tabela `rides`.
import { useSyncExternalStore } from 'react';

import { SAMPLE_GROUP_RIDERS, SAMPLE_PLANNED, SAMPLE_RIDERS } from './sample-data';
import { supabase } from './supabase';

export type LatLng = { latitude: number; longitude: number };

export type MeetingPoint = LatLng & {
  name: string;
  kind: 'posto' | 'comida' | 'reagrupar';
};

export type RidePlan = {
  title: string;
  from: string;
  to: string;
  distanceKm: number;
  durationMin: number;
  points: LatLng[];
  curvesPerKm?: number;
  meetingPoint?: MeetingPoint | null;
  /** Saída marcada (ISO). Usada na previsão do tempo. */
  startsAt?: string;
  /** Grupo ao vivo do rolê. Num evento, é o grupo de quem confirmou presença. */
  groupId?: string;
  groupName?: string;
  /** Quem está no mapa ao vivo. Sem isso, o grupo de exemplo inteiro. */
  riderIds?: string[];
  eventId?: string;
};

/** Com o Supabase ligado, começa sem rolê planejado (nada de viagem de exemplo). */
const NO_PLAN: RidePlan = { title: '', from: '', to: '', distanceKm: 0, durationMin: 0, points: [] };

let plan: RidePlan = supabase
  ? { ...NO_PLAN, meetingPoint: null }
  : {
      ...SAMPLE_PLANNED,
      startsAt: nextSaturdayAt8(),
      meetingPoint: null,
    };
const listeners = new Set<() => void>();

export function useRidePlan() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => plan,
    () => plan,
  );
}

export function getRidePlan() {
  return plan;
}

export async function setRidePlan(next: Partial<RidePlan>, groupId?: string) {
  plan = { ...plan, ...next };
  listeners.forEach((l) => l());
  if (supabase && groupId) {
    await supabase.from('rides').insert({
      group_id: groupId,
      title: plan.title,
      from_label: plan.from,
      to_label: plan.to,
      planned_route: plan.points,
      planned_distance_km: plan.distanceKm,
      planned_duration_min: plan.durationMin,
      meeting_point: plan.meetingPoint ?? null,
      started_at: plan.startsAt,
    });
  }
}

/** Pilotos que aparecem no mapa ao vivo deste rolê. */
export function planRiders(p: RidePlan) {
  const ids = p.riderIds;
  // TODO: com Supabase, vem de group_members do grupo do rolê.
  return ids ? SAMPLE_RIDERS.filter((r) => ids.includes(r.id)) : SAMPLE_GROUP_RIDERS;
}

export function nextSaturdayAt8() {
  const d = new Date();
  d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7));
  d.setHours(8, 0, 0, 0);
  return d.toISOString();
}
