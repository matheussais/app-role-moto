// Eventos de rolê: uma rota com data marcada, convite e lista de presença.
// Quem confirma "Vou" entra no grupo ao vivo do evento e aparece no mapa no dia.
// No modo demonstração fica tudo na memória; com Supabase, nas tabelas
// `events` e `event_rsvps` (veja supabase/migrations/0004_comunidade.sql).
import { Linking } from 'react-native';
import { useSyncExternalStore } from 'react';

import { inviteLink } from './groups';
import { nextSaturdayAt8, setRidePlan, type LatLng } from './ride-plan';
import { ME } from './sample-data';
import { SAMPLE_FAMOUS_ROUTES } from './sample-routes';
import { supabase } from './supabase';

export type Rsvp = 'vou' | 'talvez' | 'nao_vou';

export type RideEvent = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  /** Onde a galera se encontra antes de sair. */
  meetingPlace: string;
  from: string;
  to: string;
  distanceKm: number;
  durationMin: number;
  curvesPerKm?: number;
  points: LatLng[];
  organizerId: string;
  organizerName: string;
  /** Público aparece no calendário da região; convidados, só com o link. */
  visibility: 'publico' | 'convidados';
  /** Grupo ao vivo do evento: quem confirma entra nele. */
  groupId: string;
  inviteCode: string;
  rsvps: Record<string, Rsvp>;
};

export type NewEvent = Pick<
  RideEvent,
  | 'title'
  | 'description'
  | 'startsAt'
  | 'meetingPlace'
  | 'from'
  | 'to'
  | 'distanceKm'
  | 'durationMin'
  | 'curvesPerKm'
  | 'points'
  | 'visibility'
>;

const toPoints = (pts: [number, number][]) => pts.map(([latitude, longitude]) => ({ latitude, longitude }));

function daysFromNow(days: number, hour: number) {
  const d = new Date(nextSaturdayAt8());
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

const ubatuba = SAMPLE_FAMOUS_ROUTES.find((r) => r.id === 'sjc-ubatuba')!;
const sp50 = SAMPLE_FAMOUS_ROUTES.find((r) => r.id === 'sp50')!;

let events: RideEvent[] = [
  {
    id: 'ev-ubatuba',
    title: 'Bate e volta São José → Ubatuba',
    description: 'Descida da serra com parada pra almoçar na praia. Volta no fim da tarde.',
    startsAt: daysFromNow(0, 7),
    meetingPlace: 'Posto na saída da Dutra (Via Dutra, km 154)',
    from: 'São José dos Campos',
    to: 'Ubatuba',
    distanceKm: ubatuba.distanceKm,
    durationMin: ubatuba.durationMin,
    curvesPerKm: ubatuba.curvesPerKm,
    points: toPoints(ubatuba.points),
    organizerId: ME.id,
    organizerName: ME.name,
    visibility: 'publico',
    groupId: 'grupo-ev-ubatuba',
    inviteCode: 'UBA7RX',
    rsvps: {
      mt: 'vou',
      ju: 'vou',
      ra: 'vou',
      du: 'vou',
      bi: 'vou',
      le: 'vou',
      ca: 'vou',
      gu: 'vou',
      fe: 'vou',
      ja: 'vou',
    },
  },
  {
    id: 'ev-sp50',
    title: 'Estrada Velha de Campos do Jordão',
    description: 'Subida pela SP-50, muita curva. Ritmo tranquilo, ninguém fica pra trás.',
    startsAt: daysFromNow(7, 8),
    meetingPlace: 'Praça Afonso Pena, São José dos Campos',
    from: 'São José dos Campos',
    to: 'Campos do Jordão',
    distanceKm: sp50.distanceKm,
    durationMin: sp50.durationMin,
    curvesPerKm: sp50.curvesPerKm,
    points: toPoints(sp50.points),
    organizerId: 'ju',
    organizerName: 'Juliana',
    visibility: 'publico',
    groupId: 'grupo-ev-sp50',
    inviteCode: 'SP50JU',
    rsvps: { ju: 'vou', ra: 'vou', bi: 'talvez', du: 'nao_vou' },
  },
  {
    id: 'ev-encontro',
    title: 'Encontro de motos de Taubaté',
    description: 'Encontro aberto com food trucks e exposição. Saída em comboio de São José.',
    startsAt: daysFromNow(14, 9),
    meetingPlace: 'Parque da Cidade, São José dos Campos',
    from: 'São José dos Campos',
    to: 'Taubaté',
    distanceKm: 45,
    durationMin: 40,
    points: toPoints(ubatuba.points.slice(0, 60)),
    organizerId: 'gu',
    organizerName: 'Gui',
    visibility: 'publico',
    groupId: 'grupo-ev-encontro',
    inviteCode: 'TBT9GU',
    rsvps: { gu: 'vou', fe: 'vou', ca: 'talvez' },
  },
];

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Eventos futuros, do mais próximo ao mais distante. */
export function useEvents() {
  return useSyncExternalStore(
    subscribe,
    () => events,
    () => events,
  );
}

export function useEvent(id: string | undefined) {
  const all = useEvents();
  return all.find((e) => e.id === id);
}

export function going(e: RideEvent) {
  return Object.entries(e.rsvps)
    .filter(([, v]) => v === 'vou')
    .map(([k]) => k);
}

export function countBy(e: RideEvent, status: Rsvp) {
  return Object.values(e.rsvps).filter((v) => v === status).length;
}

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export async function createEvent(input: NewEvent): Promise<RideEvent> {
  if (supabase) {
    // Cria o evento, o grupo ao vivo dele e já confirma o organizador.
    const { data, error } = await supabase.rpc('create_event', {
      p_title: input.title,
      p_description: input.description,
      p_starts_at: input.startsAt,
      p_meeting_place: input.meetingPlace,
      p_from_label: input.from,
      p_to_label: input.to,
      p_distance_km: input.distanceKm,
      p_duration_min: input.durationMin,
      p_curves_per_km: input.curvesPerKm ?? null,
      p_route: input.points,
      p_visibility: input.visibility,
    });
    if (error) throw new Error(error.message);
    const row = data as { id: string; group_id: string; invite_code: string };
    const ev: RideEvent = {
      ...input,
      id: row.id,
      groupId: row.group_id,
      inviteCode: row.invite_code,
      organizerId: ME.id,
      organizerName: ME.name,
      rsvps: { [ME.id]: 'vou' },
    };
    events = sortEvents([...events, ev]);
    emit();
    return ev;
  }
  const id = `ev-${Date.now()}`;
  const ev: RideEvent = {
    ...input,
    id,
    groupId: `grupo-${id}`,
    inviteCode: randomCode(),
    organizerId: ME.id,
    organizerName: ME.name,
    rsvps: { [ME.id]: 'vou' },
  };
  events = sortEvents([...events, ev]);
  emit();
  return ev;
}

/** Responde ao convite. "Vou" coloca a pessoa no grupo ao vivo do evento (no banco, por gatilho). */
export async function answerEvent(eventId: string, status: Rsvp) {
  if (supabase) {
    const { error } = await supabase.rpc('answer_event', {
      p_event_id: eventId,
      p_status: status,
    });
    if (error) throw new Error(error.message);
  }
  events = events.map((e) => (e.id === eventId ? { ...e, rsvps: { ...e.rsvps, [ME.id]: status } } : e));
  emit();
}

function sortEvents(list: RideEvent[]) {
  return [...list].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export function eventInviteMessage(e: RideEvent) {
  const d = new Date(e.startsAt);
  const when = `${d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' })} às ${d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  return (
    `Bora de moto? 🏍️ ${e.title}\n` +
    `${when}, saída de ${e.meetingPlace}.\n` +
    `${e.from} → ${e.to}, ${e.distanceKm.toLocaleString('pt-BR')} km.\n` +
    `Confirma presença aqui: ${inviteLink(e.inviteCode)}`
  );
}

export function shareEventOnWhatsApp(e: RideEvent) {
  return Linking.openURL(`https://wa.me/?text=${encodeURIComponent(eventInviteMessage(e))}`);
}

/** No dia: abre o mapa ao vivo do evento com a rota e todo mundo que confirmou. */
export function startEventRide(e: RideEvent) {
  return setRidePlan({
    title: e.title,
    from: e.from,
    to: e.to,
    distanceKm: e.distanceKm,
    durationMin: e.durationMin,
    curvesPerKm: e.curvesPerKm,
    points: e.points,
    startsAt: e.startsAt,
    meetingPoint: null,
    groupId: e.groupId,
    groupName: e.title,
    riderIds: going(e),
    eventId: e.id,
  });
}

/** O evento começa a aparecer como "hoje" 3 horas antes da saída. */
export function isHappeningSoon(e: RideEvent, now = Date.now()) {
  const t = new Date(e.startsAt).getTime();
  return now >= t - 3 * 3_600_000 && now <= t + 12 * 3_600_000;
}

/** "25/12" + "07:30" → ISO, no próximo ano se a data já passou. */
export function parseWhen(date: string, time: string): string | null {
  const dm = date.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);
  const hm = time.trim().match(/^(\d{1,2})[:h](\d{2})?$/);
  if (!dm || !hm) return null;
  const now = new Date();
  let year = dm[3] ? Number(dm[3].length === 2 ? `20${dm[3]}` : dm[3]) : now.getFullYear();
  const d = new Date(year, Number(dm[2]) - 1, Number(dm[1]), Number(hm[1]), Number(hm[2] ?? 0));
  if (d.getDate() !== Number(dm[1]) || Number(hm[1]) > 23) return null;
  if (!dm[3] && d.getTime() < now.getTime() - 3_600_000) {
    year += 1;
    d.setFullYear(year);
  }
  return d.toISOString();
}
