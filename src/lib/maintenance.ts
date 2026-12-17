// Manutenção da moto: tipos de serviço, intervalos e o que está vencendo.

export type ServiceType =
  | 'oleo'
  | 'filtro-oleo'
  | 'relacao'
  | 'pneu-dianteiro'
  | 'pneu-traseiro'
  | 'freio'
  | 'revisao'
  | 'outro';

export const SERVICE_LABEL: Record<ServiceType, string> = {
  oleo: 'Troca de óleo',
  'filtro-oleo': 'Filtro de óleo',
  relacao: 'Relação (corrente, coroa e pinhão)',
  'pneu-dianteiro': 'Pneu dianteiro',
  'pneu-traseiro': 'Pneu traseiro',
  freio: 'Pastilhas de freio',
  revisao: 'Revisão geral',
  outro: 'Outro serviço',
};

export type VehicleKind = 'moto' | 'bike' | 'carro' | 'equipamento';

/** Nomes que mudam na bicicleta. */
const BIKE_LABEL: Partial<Record<ServiceType, string>> = {
  oleo: 'Lubrificar a corrente',
  relacao: 'Corrente e cassete',
  freio: 'Pastilhas de freio',
  revisao: 'Revisão na bike shop',
};

export const serviceLabel = (t: ServiceType, kind: VehicleKind = 'moto') =>
  (kind === 'bike' ? BIKE_LABEL[t] : undefined) ?? SERVICE_LABEL[t];

export type ServiceInterval = { type: ServiceType; everyKm: number | null; everyMonths: number | null };

/**
 * Intervalos iniciais, genéricos. Cada moto tem os seus no manual do fabricante:
 * a pessoa ajusta na tela da moto.
 */
export const DEFAULT_INTERVALS: ServiceInterval[] = [
  { type: 'oleo', everyKm: 6000, everyMonths: 12 },
  { type: 'filtro-oleo', everyKm: 12000, everyMonths: 12 },
  { type: 'relacao', everyKm: 20000, everyMonths: null },
  { type: 'pneu-traseiro', everyKm: 12000, everyMonths: 60 },
  { type: 'pneu-dianteiro', everyKm: 18000, everyMonths: 60 },
  { type: 'freio', everyKm: 15000, everyMonths: null },
  { type: 'revisao', everyKm: 12000, everyMonths: 12 },
];

/** Intervalos iniciais para bicicleta. */
export const BICYCLE_INTERVALS: ServiceInterval[] = [
  { type: 'oleo', everyKm: 300, everyMonths: 1 },
  { type: 'relacao', everyKm: 4000, everyMonths: null },
  { type: 'freio', everyKm: 2500, everyMonths: null },
  { type: 'pneu-traseiro', everyKm: 4000, everyMonths: 24 },
  { type: 'pneu-dianteiro', everyKm: 6000, everyMonths: 24 },
  { type: 'revisao', everyKm: null, everyMonths: 12 },
];

export type MaintenanceRecord = {
  id: string;
  bikeId: string;
  type: ServiceType;
  /** AAAA-MM-DD */
  date: string;
  odometerKm: number;
  costBRL: number | null;
  shop: string | null;
  notes: string | null;
};

export type DueStatus = {
  type: ServiceType;
  level: 'ok' | 'em-breve' | 'vencido' | 'sem-registro';
  kmLeft: number | null;
  daysLeft: number | null;
  last: MaintenanceRecord | null;
};

/** Avisa "em breve" com menos de 10% do intervalo ou 500 km, ou 30 dias. */
const SOON_KM = (every: number) => Math.max(500, every * 0.1);
const SOON_DAYS = 30;

export function dueStatus(
  interval: ServiceInterval,
  records: MaintenanceRecord[],
  currentKm: number,
  today: Date = new Date(),
): DueStatus {
  const last =
    records
      .filter((r) => r.type === interval.type)
      .sort((a, b) => b.date.localeCompare(a.date) || b.odometerKm - a.odometerKm)[0] ?? null;
  if (!last) return { type: interval.type, level: 'sem-registro', kmLeft: null, daysLeft: null, last: null };

  const kmLeft = interval.everyKm != null ? last.odometerKm + interval.everyKm - currentKm : null;
  let daysLeft: number | null = null;
  if (interval.everyMonths != null) {
    const due = parseLocalDate(last.date);
    due.setMonth(due.getMonth() + interval.everyMonths);
    daysLeft = Math.round((due.getTime() - startOfDay(today).getTime()) / 86_400_000);
  }

  const overdue = (kmLeft != null && kmLeft <= 0) || (daysLeft != null && daysLeft <= 0);
  const soon =
    (kmLeft != null && interval.everyKm != null && kmLeft <= SOON_KM(interval.everyKm)) ||
    (daysLeft != null && daysLeft <= SOON_DAYS);
  return { type: interval.type, level: overdue ? 'vencido' : soon ? 'em-breve' : 'ok', kmLeft, daysLeft, last };
}

/** Ordem de exibição: vencidos, em breve, sem registro, em dia. */
export function sortByUrgency(list: DueStatus[]): DueStatus[] {
  const rank = { vencido: 0, 'em-breve': 1, 'sem-registro': 2, ok: 3 } as const;
  return [...list].sort((a, b) => rank[a.level] - rank[b.level] || (a.kmLeft ?? 1e9) - (b.kmLeft ?? 1e9));
}

export function describeDue(s: DueStatus): string {
  if (s.level === 'sem-registro') return 'Sem registro. Anote a última vez que fez.';
  const { kmLeft, daysLeft } = s;
  const late = [
    kmLeft != null && kmLeft <= 0 ? `passou ${fmt(-kmLeft)} km` : null,
    daysLeft != null && daysLeft <= 0 ? `venceu há ${-daysLeft} dias` : null,
  ].filter(Boolean);
  if (late.length) return late.join(' e ');
  const left = [kmLeft != null ? `${fmt(kmLeft)} km` : null, daysLeft != null ? formatDays(daysLeft) : null].filter(
    Boolean,
  );
  return `faltam ${left.join(' ou ')}`;
}

export function totalSpent(records: MaintenanceRecord[]) {
  return records.reduce((sum, r) => sum + (r.costBRL ?? 0), 0);
}

export const formatBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

/** 40 dias, 5 meses, 4 anos: o que for mais fácil de ler. */
function formatDays(d: number) {
  if (d >= 730) return `${Math.floor(d / 365)} anos`;
  if (d >= 60) return `${Math.floor(d / 30)} meses`;
  return `${d} dias`;
}

const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR');

/** Data de hoje no fuso do celular, como AAAA-MM-DD. */
export function todayISO(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseLocalDate(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
