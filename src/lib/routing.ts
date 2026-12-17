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
    routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
  };
  const r = data.routes?.[0];
  if (!r) throw new Error('Nenhuma rota encontrada entre esses pontos.');
  return {
    points: r.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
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
