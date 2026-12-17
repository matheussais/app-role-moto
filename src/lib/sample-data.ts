// Dados de exemplo para o modo demonstração. Pessoas e motos são fictícias.
import { rideStats } from './stats';
import type { LivePosition, Post, Rider, RoutePoint } from './types';

export const SAMPLE_RIDERS: Rider[] = [
  { id: 'mt', name: 'Matheus', initials: 'MA', color: '#e3342b', bike: 'Honda CB 500X 2022' },
  { id: 'ju', name: 'Juliana', initials: 'JU', color: '#2f7de1', bike: 'Yamaha MT-07 2021' },
  { id: 'ra', name: 'Rafa', initials: 'RA', color: '#16a37b', bike: 'BMW G 310 GS 2023' },
  { id: 'du', name: 'Dudu', initials: 'DU', color: '#8a4fd8', bike: 'Triumph Tiger 660 2024' },
  { id: 'bi', name: 'Bia', initials: 'BI', color: '#e08a12', bike: 'Kawasaki Z400 2022' },
  { id: 'ja', name: 'Japa', initials: 'JA', color: '#5b6470', bike: 'Honda XRE 300 2020' },
];

export const ME = SAMPLE_RIDERS[0];

// Curitiba → Quatro Barras → Estrada da Graciosa → Morretes (aproximado).
const WAYPOINTS: [number, number][] = [
  [-25.4284, -49.2733],
  [-25.3967, -49.1772],
  [-25.3655, -49.0767],
  [-25.3402, -48.9921],
  [-25.3561, -48.9346],
  [-25.4021, -48.8902],
  [-25.4398, -48.8611],
  [-25.4769, -48.8343],
];

/** Trajeto de exemplo com um ponto a cada ~15 s. */
export function sampleRoute(start = Date.now() - 2 * 3_600_000): RoutePoint[] {
  const pts: RoutePoint[] = [];
  let t = start;
  WAYPOINTS.slice(1).forEach(([lat, lon], i) => {
    const [pLat, pLon] = WAYPOINTS[i];
    const steps = 40;
    for (let s = 0; s < steps; s++) {
      const f = s / steps;
      const speedKmh = 30 + 40 * Math.abs(Math.sin((i * steps + s) / 9));
      pts.push({
        latitude: pLat + (lat - pLat) * f,
        longitude: pLon + (lon - pLon) * f,
        timestamp: t,
        speed: speedKmh / 3.6,
      });
      t += 15_000;
    }
  });
  const [lat, lon] = WAYPOINTS[WAYPOINTS.length - 1];
  pts.push({ latitude: lat, longitude: lon, timestamp: t, speed: 0 });
  return pts;
}

/** Posições ao vivo de exemplo: o grupo junto e o Japa para trás. */
export function sampleLivePositions(progress: number): LivePosition[] {
  const route = sampleRoute();
  const at = (f: number) => route[Math.max(0, Math.min(route.length - 1, Math.floor(f * route.length)))];
  const offsets: Record<string, number> = { mt: 0, ju: 0.012, ra: 0.024, du: -0.01, bi: 0.018, ja: -0.16 };
  return SAMPLE_RIDERS.map((r) => {
    const p = at(progress + offsets[r.id]);
    return {
      userId: r.id,
      latitude: p.latitude,
      longitude: p.longitude,
      speedKmh: r.id === 'ja' ? 0 : Math.round((p.speed ?? 0) * 3.6),
      updatedAt: new Date().toISOString(),
    };
  });
}

const route = sampleRoute();

export const SAMPLE_POSTS: Post[] = [
  {
    id: 'p1',
    author: SAMPLE_RIDERS[1],
    title: 'Estrada da Graciosa',
    caption: 'Serra com o bonde. Barreado em Morretes!',
    createdAt: new Date(Date.now() - 86_400_000).toISOString(),
    stats: rideStats(route),
    route,
    mediaUris: [],
    tagged: SAMPLE_RIDERS.filter((r) => r.id !== 'ju'),
  },
  {
    id: 'p2',
    author: { id: 'ca', name: 'Carla Moto Trips', initials: 'CA', color: '#c2417a', bike: 'Ducati Multistrada V2' },
    title: 'Serra do Rio do Rastro',
    caption: 'Curva atrás de curva.',
    createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    stats: { distanceKm: 210, movingMinutes: 280, avgSpeedKmh: 44, maxSpeedKmh: 96 },
    route,
    mediaUris: [],
    tagged: [],
    suggested: true,
  },
];
