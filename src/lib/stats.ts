import type { LivePosition, RideStats, RoutePoint } from './types';

const EARTH_RADIUS_KM = 6371;
/** Abaixo disso a moto é considerada parada (km/h). */
const STOPPED_KMH = 5;
/** Leituras acima disso são tratadas como erro de GPS (km/h). */
const MAX_PLAUSIBLE_KMH = 300;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Distância, tempo em movimento, velocidade média e máxima de um trajeto. */
export function rideStats(points: RoutePoint[]): RideStats {
  let distance = 0;
  let movingMs = 0;
  let maxKmh = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    const dt = cur.timestamp - prev.timestamp;
    if (dt <= 0) continue;
    const d = distanceKm(prev, cur);
    const segKmh = d / (dt / 3_600_000);
    if (segKmh > MAX_PLAUSIBLE_KMH) continue;

    distance += d;
    if (segKmh >= STOPPED_KMH) movingMs += dt;

    const gpsKmh = cur.speed != null && cur.speed >= 0 ? cur.speed * 3.6 : segKmh;
    if (gpsKmh <= MAX_PLAUSIBLE_KMH) maxKmh = Math.max(maxKmh, gpsKmh);
  }

  const movingHours = movingMs / 3_600_000;
  return {
    distanceKm: round1(distance),
    movingMinutes: Math.round(movingMs / 60_000),
    avgSpeedKmh: movingHours > 0 ? Math.round(distance / movingHours) : 0,
    maxSpeedKmh: Math.round(maxKmh),
  };
}

/**
 * Quem ficou para trás: piloto mais longe do restante do grupo além do limite.
 * Usa a distância até o centro do grupo, então funciona sem saber a rota.
 */
export function ridersFarBehind(positions: LivePosition[], limitKm: number): LivePosition[] {
  if (positions.length < 2) return [];
  const center = {
    latitude: median(positions.map((p) => p.latitude)),
    longitude: median(positions.map((p) => p.longitude)),
  };
  return positions.filter((p) => distanceKm(p, center) > limitKm);
}

export function formatKm(km: number): string {
  return `${km.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km`;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m} min`;
}

function round1(n: number) {
  return Math.round(n * 10) / 10;
}

function median(values: number[]) {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}
