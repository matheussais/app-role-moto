// Dados de exemplo para o modo demonstração. Pessoas e motos são fictícias.
import { rideStats } from './stats';
import { SJC_TO_CAMPOS_DO_JORDAO } from './sample-route';
import type { LivePosition, Post, Rider, RoutePoint } from './types';

export const SAMPLE_RIDERS: Rider[] = [
  {
    id: 'mt',
    name: 'Matheus',
    initials: 'MA',
    color: '#2a9d3a',
    bike: 'Kawasaki ZX-6R 2013',
  },
  {
    id: 'ju',
    name: 'Juliana',
    initials: 'JU',
    color: '#2f7de1',
    bike: 'Yamaha MT-07 2021',
  },
  {
    id: 'ra',
    name: 'Rafa',
    initials: 'RA',
    color: '#16a37b',
    bike: 'BMW G 310 GS 2023',
  },
  {
    id: 'du',
    name: 'Dudu',
    initials: 'DU',
    color: '#8a4fd8',
    bike: 'Triumph Tiger 660 2024',
  },
  {
    id: 'bi',
    name: 'Bia',
    initials: 'BI',
    color: '#e08a12',
    bike: 'Kawasaki Z400 2022',
  },
  {
    id: 'ja',
    name: 'Japa',
    initials: 'JA',
    color: '#5b6470',
    bike: 'Honda XRE 300 2020',
  },
  {
    id: 'le',
    name: 'Léo',
    initials: 'LE',
    color: '#c2410c',
    bike: 'Honda CB 650R 2023',
  },
  {
    id: 'ca',
    name: 'Carol',
    initials: 'CA',
    color: '#db2777',
    bike: 'Royal Enfield Himalayan 2024',
  },
  {
    id: 'gu',
    name: 'Gui',
    initials: 'GU',
    color: '#0e7490',
    bike: 'Yamaha Ténéré 700 2022',
  },
  {
    id: 'fe',
    name: 'Fê',
    initials: 'FE',
    color: '#65a30d',
    bike: 'Suzuki V-Strom 650 2021',
  },
  // Motociclistas que você ainda não conhece (aparecem nos rolês abertos).
  {
    id: 'th',
    name: 'Thiago',
    initials: 'TH',
    color: '#9333ea',
    bike: 'Honda NC 750X 2022',
    city: 'Caçapava',
    ridesCount: 14,
  },
  {
    id: 'pa',
    name: 'Paulo',
    initials: 'PA',
    color: '#0f766e',
    bike: 'Yamaha Fazer 250 2020',
    city: 'Caçapava',
    ridesCount: 3,
  },
  {
    id: 'an',
    name: 'Ana',
    initials: 'AN',
    color: '#be123c',
    bike: 'Honda CB 300F 2024',
    city: 'Jacareí',
    ridesCount: 6,
  },
];

/** O grupo de exemplo do mapa ao vivo (os 4 últimos só aparecem nos eventos). */
export const SAMPLE_GROUP_RIDERS = SAMPLE_RIDERS.slice(0, 6);

export const ME = SAMPLE_RIDERS[0];

/** Trajeto de exemplo sobre a rota real até Campos do Jordão, um ponto a cada ~20 s. */
export function sampleRoute(start = Date.now() - 2 * 3_600_000): RoutePoint[] {
  let t = start;
  return SJC_TO_CAMPOS_DO_JORDAO.map(([latitude, longitude], i) => {
    const speedKmh = 35 + 35 * Math.abs(Math.sin(i / 9));
    const p = { latitude, longitude, timestamp: t, speed: speedKmh / 3.6 };
    t += 22_000;
    return p;
  });
}

/** Rota planejada do rolê de exemplo. */
export const SAMPLE_PLANNED = {
  title: 'Rolê pra Campos do Jordão',
  from: 'São José dos Campos',
  to: 'Campos do Jordão',
  distanceKm: 83,
  durationMin: 90,
  points: SJC_TO_CAMPOS_DO_JORDAO.map(([latitude, longitude]) => ({
    latitude,
    longitude,
  })),
};

/** Posições ao vivo de exemplo: o grupo junto e o Japa para trás. */
export function sampleLivePositions(
  progress: number,
  routePoints?: { latitude: number; longitude: number }[],
): LivePosition[] {
  const route = routePoints?.length ? routePoints.map((p) => ({ ...p, speed: 16 })) : sampleRoute();
  const at = (f: number) => route[Math.max(0, Math.min(route.length - 1, Math.floor(f * route.length)))];
  const offsets: Record<string, number> = {
    mt: 0,
    ju: 0.02,
    ra: 0.035,
    du: -0.015,
    bi: 0.05,
    ja: -0.18,
  };
  return SAMPLE_RIDERS.map((r, i) => {
    const p = at(progress + (offsets[r.id] ?? 0.008 * (i - 7)));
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
    title: 'Campos do Jordão',
    caption: 'Subida da serra com o bonde. Chocolate quente no Capivari!',
    createdAt: new Date(Date.now() - 86_400_000).toISOString(),
    stats: rideStats(route),
    route,
    mediaUris: [],
    tagged: SAMPLE_RIDERS.filter((r) => r.id !== 'ju'),
  },
  {
    id: 'p2',
    author: {
      id: 'ca',
      name: 'Carla Moto Trips',
      initials: 'CA',
      color: '#c2417a',
      bike: 'Ducati Multistrada V2',
    },
    title: 'Serra do Rio do Rastro',
    caption: 'Curva atrás de curva.',
    createdAt: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    stats: {
      distanceKm: 210,
      movingMinutes: 280,
      avgSpeedKmh: 44,
      maxSpeedKmh: 96,
    },
    route,
    mediaUris: [],
    tagged: [],
    suggested: true,
  },
];
