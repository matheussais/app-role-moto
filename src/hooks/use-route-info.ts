import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { fetchPoisAlongRoute, fetchRainAlongRoute, samplesAlong, type Poi, type RainCheck } from '@/lib/along-route';
import type { RidePlan } from '@/lib/ride-plan';
import { isDemoMode } from '@/lib/supabase';

type Info = {
  pois: Poi[];
  rain: RainCheck[];
  loading: boolean;
  error: string | null;
  isSample: boolean;
};

/** Exemplo para a prévia no navegador e o modo demonstração. */
function sampleInfo(plan: RidePlan): Pick<Info, 'pois' | 'rain'> {
  const s = samplesAlong(plan.points, 1);
  const at = (km: number) => s[Math.min(s.length - 1, Math.round(km))];
  const total = s[s.length - 1]?.km ?? 0;
  const mk = (kind: Poi['kind'], km: number, name: string, max?: number): Poi => ({
    id: `${kind}-${km}`,
    kind,
    name,
    maxSpeedKmh: max ?? null,
    km,
    latitude: at(km).latitude,
    longitude: at(km).longitude,
  });
  const pois = [
    mk('posto', 3, 'Posto na saída'),
    mk('radar', 9, 'Radar', 60),
    mk('posto', 18, 'Posto da rodovia'),
    mk('radar', 27, 'Radar', 80),
    mk('posto', Math.round(total * 0.5), 'Posto com lanchonete'),
    mk('radar', Math.round(total * 0.62), 'Radar', 60),
    mk('posto', Math.round(total * 0.85), 'Último posto antes da serra'),
  ].filter((p) => p.km < total);
  const start = new Date(plan.startsAt ?? Date.now());
  const rain = samplesAlong(plan.points, 20).map((p) => ({
    ...p,
    km: Math.round(p.km),
    at: new Date(start.getTime() + (p.km / 55) * 3_600_000).toISOString(),
    chance: p.km > total * 0.7 ? 65 : p.km > total * 0.5 ? 35 : 10,
    mm: p.km > total * 0.7 ? 1.2 : 0,
  }));
  return { pois, rain };
}

export function useRouteInfo(plan: RidePlan): Info {
  const sample = Platform.OS === 'web' || isDemoMode;
  const [info, setInfo] = useState<Info>(() =>
    sample
      ? { ...sampleInfo(plan), loading: false, error: null, isSample: true }
      : { pois: [], rain: [], loading: plan.points.length > 0, error: null, isSample: false },
  );

  useEffect(() => {
    if (sample || !plan.points.length) return;
    let alive = true;
    Promise.allSettled([
      fetchPoisAlongRoute(plan.points),
      fetchRainAlongRoute(plan.points, new Date(plan.startsAt ?? Date.now())),
    ]).then(([pois, rain]) => {
      if (!alive) return;
      setInfo({
        pois: pois.status === 'fulfilled' ? pois.value : [],
        rain: rain.status === 'fulfilled' ? rain.value : [],
        loading: false,
        error: pois.status === 'rejected' || rain.status === 'rejected' ? 'Parte das informações não carregou.' : null,
        isSample: false,
      });
    });
    return () => {
      alive = false;
    };
  }, [plan.points, plan.startsAt, sample]);

  // No modo de exemplo, recalcula quando a rota muda.
  const [planRef, setPlanRef] = useState(plan.points);
  if (sample && planRef !== plan.points) {
    setPlanRef(plan.points);
    setInfo({
      ...sampleInfo(plan),
      loading: false,
      error: null,
      isSample: true,
    });
  }

  return info;
}
