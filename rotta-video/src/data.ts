// Dados do rolê de sábado mostrado no vídeo. Pilotos e motos são os mesmos do modo
// demonstração do app (src/lib/sample-data.ts); a rota é a real, do OSRM (src/lib/sample-route.ts).
import { SJC_TO_CAMPOS_DO_JORDAO } from '../../src/lib/sample-route';

export type Rider = { id: string; name: string; initials: string; color: string; bike: string };

export const RIDERS: Rider[] = [
  { id: 'mt', name: 'Matheus', initials: 'MA', color: '#2a9d3a', bike: 'Kawasaki ZX-6R 2013' },
  { id: 'ju', name: 'Juliana', initials: 'JU', color: '#2f7de1', bike: 'Yamaha MT-07 2021' },
  { id: 'ra', name: 'Rafa', initials: 'RA', color: '#16a37b', bike: 'BMW G 310 GS 2023' },
  { id: 'du', name: 'Dudu', initials: 'DU', color: '#8a4fd8', bike: 'Triumph Tiger 660 2024' },
  { id: 'bi', name: 'Bia', initials: 'BI', color: '#e08a12', bike: 'Kawasaki Z400 2022' },
  { id: 'ja', name: 'Japa', initials: 'JA', color: '#5b6470', bike: 'Honda XRE 300 2020' },
];

export const GROUP = { name: 'Bonde da Serra', code: 'GRC7K2' };

export const RIDE = {
  from: 'São José dos Campos',
  to: 'Campos do Jordão',
  km: 92,
  duration: '2h05',
  avgKmh: 52,
  maxKmh: 84,
  date: 'Sábado, 6h30',
  meeting: 'Posto da Av. São João',
  fuel: 'Posto em Monteiro Lobato',
  weather: '14° e sol na serra',
};

/** Rota em coordenadas de tela (quadro 1000 x 1000), mantendo a proporção do mapa real. */
function project(points: [number, number][]) {
  const lat0 = (-23.0 * Math.PI) / 180;
  const xy = points.map(([lat, lng]) => [lng * Math.cos(lat0), -lat] as const);
  const xs = xy.map((p) => p[0]);
  const ys = xy.map((p) => p[1]);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = 860 / Math.max(maxX - minX, maxY - minY);
  const offX = (1000 - (maxX - minX) * scale) / 2;
  const offY = (1000 - (maxY - minY) * scale) / 2;
  return xy.map(([x, y]) => [offX + (x - minX) * scale, offY + (y - minY) * scale] as const);
}

export const ROUTE_XY = project(SJC_TO_CAMPOS_DO_JORDAO);
export const ROUTE_D = ROUTE_XY.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
