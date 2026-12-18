// O que tem no caminho do rolê: postos, radares e previsão de chuva.
//
// Postos e radares vêm do OpenStreetMap pela Overpass API (gratuita, sem chave).
// A chuva vem do Open-Meteo (gratuito, sem chave), na hora em que o grupo deve
// passar por cada trecho.
import { distanceKm } from './stats';

export type LatLng = { latitude: number; longitude: number };

export type Poi = LatLng & {
  id: string;
  kind: 'posto' | 'radar';
  name: string;
  /** Limite de velocidade do radar, quando o mapa informa. */
  maxSpeedKmh?: number | null;
  /** Distância desde a saída, ao longo da rota. */
  km: number;
};

export type RainCheck = LatLng & {
  km: number;
  /** Hora prevista de passagem (ISO). */
  at: string;
  /** Chance de chuva (0–100). */
  chance: number;
  /** Milímetros previstos naquela hora. */
  mm: number;
};

// Servidores públicos da Overpass. Se um estiver lento ou fora, tenta o próximo.
const OVERPASS_SERVERS = [
  process.env.EXPO_PUBLIC_OVERPASS_URL,
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
].filter((u): u is string => !!u);

/** fetch que desiste depois de `ms`, para a tela não ficar carregando para sempre. */
async function fetchWithTimeout(url: string, init: RequestInit = {}, ms = 20_000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}
const OPEN_METEO = 'https://api.open-meteo.com/v1/forecast';

/** Pontos da rota a cada `everyKm`, com a distância acumulada. Sempre inclui o fim. */
export function samplesAlong(points: LatLng[], everyKm: number): (LatLng & { km: number })[] {
  if (!points.length) return [];
  const out = [{ ...points[0], km: 0 }];
  let acc = 0;
  let next = everyKm;
  for (let i = 1; i < points.length; i++) {
    acc += distanceKm(points[i - 1], points[i]);
    if (acc >= next) {
      out.push({ ...points[i], km: acc });
      next += everyKm;
    }
  }
  const last = points[points.length - 1];
  if (out[out.length - 1].km < acc - 0.5) out.push({ ...last, km: acc });
  return out;
}

/** Km ao longo da rota do ponto mais próximo de `p`, e a distância até a rota. */
export function locateOnRoute(p: LatLng, samples: (LatLng & { km: number })[]) {
  let best = samples[0];
  let bestD = Infinity;
  for (const s of samples) {
    const d = distanceKm(p, s);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return { km: best?.km ?? 0, offRouteKm: bestD };
}

export async function fetchPoisAlongRoute(points: LatLng[]): Promise<Poi[]> {
  const line = samplesAlong(points, 1)
    .map((p) => `${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`)
    .join(',');
  const query = `[out:json][timeout:20];(node[amenity=fuel](around:600,${line});node[highway=speed_camera](around:550,${line}););out body;`;
  let data: unknown = null;
  for (const server of OVERPASS_SERVERS) {
    try {
      const res = await fetchWithTimeout(server, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) continue;
      data = await res.json();
      break;
    } catch {
      // Tenta o próximo servidor.
    }
  }
  if (!data) throw new Error('Não deu para buscar postos e radares agora. Tente de novo em alguns minutos.');
  const fine = samplesAlong(points, 0.2);
  return (
    (
      data as {
        elements: {
          id: number;
          lat: number;
          lon: number;
          tags?: Record<string, string>;
        }[];
      }
    ).elements
      .map((e) => {
        const radar = e.tags?.highway === 'speed_camera';
        const max = Number(e.tags?.maxspeed);
        return {
          id: String(e.id),
          kind: radar ? ('radar' as const) : ('posto' as const),
          name: radar ? 'Radar' : (e.tags?.name ?? e.tags?.brand ?? 'Posto'),
          maxSpeedKmh: Number.isFinite(max) && max > 0 ? max : null,
          latitude: e.lat,
          longitude: e.lon,
          ...(({ km, offRouteKm }) => ({ km: Math.round(km * 10) / 10, offRouteKm }))(
            locateOnRoute({ latitude: e.lat, longitude: e.lon }, fine),
          ),
        };
      })
      // A busca pega um raio largo; aqui fica só o que está mesmo na beira da rota.
      .filter((p) => p.offRouteKm <= (p.kind === 'radar' ? 0.15 : 0.4))
      .map(({ offRouteKm: _off, ...p }) => p)
      .sort((a, b) => a.km - b.km)
  );
}

/**
 * Chance de chuva em cada trecho, na hora prevista de passagem.
 * `avgKmh` é a média esperada do grupo (padrão 55 km/h).
 */
export async function fetchRainAlongRoute(points: LatLng[], startsAt: Date, avgKmh = 55): Promise<RainCheck[]> {
  const samples = samplesAlong(points, 20);
  const url =
    `${OPEN_METEO}?latitude=${samples.map((s) => s.latitude.toFixed(3)).join(',')}` +
    `&longitude=${samples.map((s) => s.longitude.toFixed(3)).join(',')}` +
    `&hourly=precipitation_probability,precipitation&timezone=America%2FSao_Paulo&forecast_days=7`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error('Não deu para buscar a previsão do tempo.');
  const raw = await res.json();
  type Hourly = {
    hourly: {
      time: string[];
      precipitation_probability: number[];
      precipitation: number[];
    };
  };
  const list: Hourly[] = Array.isArray(raw) ? raw : [raw];

  return samples.map((s, i) => {
    const eta = new Date(startsAt.getTime() + (s.km / avgKmh) * 3_600_000);
    const h = list[i]?.hourly;
    const key = localHourKey(eta);
    const idx = h ? Math.max(0, h.time.indexOf(key)) : -1;
    return {
      latitude: s.latitude,
      longitude: s.longitude,
      km: Math.round(s.km),
      at: eta.toISOString(),
      chance: idx >= 0 ? (h!.precipitation_probability[idx] ?? 0) : 0,
      mm: idx >= 0 ? (h!.precipitation[idx] ?? 0) : 0,
    };
  });
}

/** Resumo para o aviso: o primeiro trecho com chance alta de chuva. */
export function rainWarning(checks: RainCheck[], threshold = 50): string | null {
  const wet = checks.filter((c) => c.chance >= threshold);
  if (!wet.length) return null;
  const first = wet[0];
  const hour = new Date(first.at).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Chance de chuva de ${first.chance}% a partir do km ${first.km}, por volta das ${hour}. Leve a capa.`;
}

/** Próximo radar à frente, para avisar no modo pilotagem. */
export function nextRadar(pois: Poi[], myKm: number, withinKm = 2) {
  return pois.find((p) => p.kind === 'radar' && p.km >= myKm && p.km - myKm <= withinKm) ?? null;
}

function localHourKey(d: Date) {
  // Open-Meteo devolve horas locais no formato AAAA-MM-DDTHH:00.
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:00`;
}
