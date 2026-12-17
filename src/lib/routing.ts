// Rota planejada do rolê: quem cria escolhe saída e destino, o app calcula o caminho
// e todos do grupo veem a mesma linha no mapa.
//
// Usa o OSRM (motor de rotas aberto, dados do OpenStreetMap). O servidor público de
// demonstração serve só para testes; em produção, trocar por um OSRM próprio ou por
// Google Directions / Mapbox Directions mudando só esta função.
import { distanceKm } from './stats';

const OSRM = process.env.EXPO_PUBLIC_OSRM_URL ?? 'https://router.project-osrm.org';

export type LatLng = { latitude: number; longitude: number };

export type PlannedRoute = {
  points: LatLng[];
  distanceKm: number;
  durationMin: number;
};

export async function planRoute(from: LatLng, to: LatLng, via: LatLng[] = []): Promise<PlannedRoute> {
  const coords = [from, ...via, to].map((p) => `${p.longitude},${p.latitude}`).join(';');
  const res = await fetch(`${OSRM}/route/v1/driving/${coords}?overview=full&geometries=geojson`);
  if (!res.ok) throw new Error('Não deu para calcular a rota agora.');
  const data = (await res.json()) as {
    routes?: {
      distance: number;
      duration: number;
      geometry: { coordinates: [number, number][] };
    }[];
  };
  const r = data.routes?.[0];
  if (!r) throw new Error('Nenhuma rota encontrada entre esses pontos.');
  return {
    points: r.geometry.coordinates.map(([longitude, latitude]) => ({
      latitude,
      longitude,
    })),
    distanceKm: Math.round(r.distance / 100) / 10,
    durationMin: Math.round(r.duration / 60),
  };
}

/** Distância de um ponto até a rota (km). Serve para avisar quem saiu do caminho. */
export function distanceToRouteKm(p: LatLng, route: LatLng[]): number {
  let best = Infinity;
  for (const q of route) best = Math.min(best, distanceKm(p, q));
  return best;
}

/** Quanto da rota (km desde a saída) a pessoa já percorreu: ponto da rota mais próximo. */
export function progressAlongRouteKm(p: LatLng, route: LatLng[]): number {
  let bestIdx = 0;
  let best = Infinity;
  route.forEach((q, i) => {
    const d = distanceKm(p, q);
    if (d < best) {
      best = d;
      bestIdx = i;
    }
  });
  let km = 0;
  for (let i = 1; i <= bestIdx; i++) km += distanceKm(route[i - 1], route[i]);
  return km;
}

// ---- Rotas com mais curvas ----

const toRad = (d: number) => (d * Math.PI) / 180;
function bearing(a: LatLng, b: LatLng) {
  const y = Math.sin(toRad(b.longitude - a.longitude)) * Math.cos(toRad(b.latitude));
  const x =
    Math.cos(toRad(a.latitude)) * Math.sin(toRad(b.latitude)) -
    Math.sin(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.cos(toRad(b.longitude - a.longitude));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

/**
 * Quanto a rota curva: soma das mudanças de direção (graus) por km.
 * Trechos menores que 30 m são juntados para o ruído do traçado não contar como curva.
 * Estrada reta fica perto de 0; serra fica acima de 100.
 */
export function curvinessPerKm(points: LatLng[]): number {
  const simplified: LatLng[] = [];
  for (const p of points) {
    const last = simplified[simplified.length - 1];
    if (!last || distanceKm(last, p) >= 0.03) simplified.push(p);
  }
  let turn = 0;
  let km = 0;
  for (let i = 1; i < simplified.length; i++) {
    km += distanceKm(simplified[i - 1], simplified[i]);
    if (i < 2) continue;
    let d = Math.abs(bearing(simplified[i - 1], simplified[i]) - bearing(simplified[i - 2], simplified[i - 1]));
    if (d > 180) d = 360 - d;
    // Retorno ou erro de traçado não é curva de estrada.
    if (d < 150) turn += d;
  }
  return km > 0 ? Math.round(turn / km) : 0;
}

export type RouteOption = PlannedRoute & { label: string; curvesPerKm: number };

/** Ponto deslocado para um lado da linha reta entre a e b (fração da distância). */
function sideVia(a: LatLng, b: LatLng, along: number, side: number): LatLng {
  const lat = a.latitude + (b.latitude - a.latitude) * along;
  const lon = a.longitude + (b.longitude - a.longitude) * along;
  // Perpendicular aproximada em graus.
  return {
    latitude: lat - (b.longitude - a.longitude) * side,
    longitude: lon + (b.latitude - a.latitude) * side,
  };
}

/**
 * Opções de rota: a mais rápida e alternativas que passam por pontos dos lados
 * do caminho direto, ordenadas por curvas. Descarta desvios que levam mais de
 * 1,8x o tempo da mais rápida.
 */
export async function planRouteOptions(from: LatLng, to: LatLng): Promise<RouteOption[]> {
  const fastest = await planRoute(from, to);
  const vias = [-0.3, -0.18, 0.18, 0.3].map((side) => sideVia(from, to, 0.5, side));
  const tries = await Promise.allSettled(vias.map((v) => planRoute(from, to, [v])));
  const all: PlannedRoute[] = [fastest];
  for (const t of tries) if (t.status === 'fulfilled') all.push(t.value);

  const scored = all
    .filter((r) => r.durationMin <= fastest.durationMin * 1.8)
    .map((r) => ({ ...r, curvesPerKm: curvinessPerKm(r.points) }))
    // Desvios quase iguais entre si: fica só um.
    .filter((r, i, arr) => arr.findIndex((o) => Math.abs(o.distanceKm - r.distanceKm) < 2) === i);

  const curvy = scored
    .filter((r) => r !== scored[0] && r.curvesPerKm > scored[0].curvesPerKm * 1.15)
    .sort((a, b) => b.curvesPerKm - a.curvesPerKm)
    .slice(0, 2);

  return [
    { ...scored[0], label: 'Mais rápida' },
    ...curvy.map((r, i) => ({
      ...r,
      label: i === 0 ? 'Mais curvas' : 'Curvas e menos desvio',
    })),
  ];
}
