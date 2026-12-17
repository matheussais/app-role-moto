// Conquistas: marcos pessoais, sem ranking entre pilotos.

export type RideSummary = {
  date: string;
  distanceKm: number;
  curvesPerKm: number;
  maxSpeedKmh: number;
  riders: number;
  startHour: number;
  /** Chegou no litoral? */
  coast: boolean;
};

export type Achievement = {
  id: string;
  title: string;
  description: string;
  emoji: string;
  /** De 0 a 1. */
  progress: number;
  progressLabel: string;
  unlocked: boolean;
};

const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function computeAchievements(rides: RideSummary[]): Achievement[] {
  const totalKm = rides.reduce((s, r) => s + r.distanceKm, 0);
  const groupRides = rides.filter((r) => r.riders >= 3).length;
  const serra = rides.filter((r) => r.curvesPerKm >= 200).length;
  const longest = Math.max(0, ...rides.map((r) => r.distanceKm));
  const early = rides.filter((r) => r.startHour < 6).length;
  const coast = rides.filter((r) => r.coast).length;

  const make = (
    id: string,
    emoji: string,
    title: string,
    description: string,
    value: number,
    goal: number,
    unit = '',
  ): Achievement => ({
    id,
    emoji,
    title,
    description,
    progress: clamp(value / goal),
    progressLabel: `${Math.min(Math.round(value), goal).toLocaleString('pt-BR')}${unit} de ${goal.toLocaleString('pt-BR')}${unit}`,
    unlocked: value >= goal,
  });

  return [
    make('primeiro-role', '🏍️', 'Primeiro rolê', 'Gravou o primeiro rolê no app.', rides.length, 1),
    make('primeira-serra', '⛰️', 'Primeira serra', 'Um rolê com mais de 200° de curva por km.', serra, 1),
    make('litoral', '🌊', 'Desceu pro litoral', 'Chegou na praia de moto.', coast, 1),
    make('mil-km', '🛣️', 'Mil quilômetros', 'Somou 1.000 km em rolês.', totalKm, 1000, ' km'),
    make('bonde', '👥', 'Bonde formado', '10 rolês com 3 ou mais pilotos.', groupRides, 10),
    make('madrugador', '🌅', 'Madrugador', 'Saiu antes das 6h da manhã.', early, 1),
    make('longao', '🧭', 'Rolê longo', 'Um rolê de 300 km ou mais.', longest, 300, ' km'),
    make('cinco-mil', '🏆', 'Cinco mil', 'Somou 5.000 km em rolês.', totalKm, 5000, ' km'),
  ];
}

/** Histórico de exemplo para o modo demonstração. */
export const SAMPLE_RIDE_HISTORY: RideSummary[] = [
  {
    date: '2026-07-05',
    distanceKm: 83,
    curvesPerKm: 96,
    maxSpeedKmh: 112,
    riders: 4,
    startHour: 8,
    coast: false,
  },
  {
    date: '2026-07-19',
    distanceKm: 87,
    curvesPerKm: 299,
    maxSpeedKmh: 98,
    riders: 6,
    startHour: 7,
    coast: false,
  },
  {
    date: '2026-08-09',
    distanceKm: 135,
    curvesPerKm: 133,
    maxSpeedKmh: 121,
    riders: 5,
    startHour: 6,
    coast: true,
  },
  {
    date: '2026-08-30',
    distanceKm: 166,
    curvesPerKm: 120,
    maxSpeedKmh: 117,
    riders: 3,
    startHour: 7,
    coast: false,
  },
  {
    date: '2026-09-13',
    distanceKm: 92,
    curvesPerKm: 310,
    maxSpeedKmh: 104,
    riders: 7,
    startHour: 5,
    coast: false,
  },
  {
    date: '2026-10-04',
    distanceKm: 270,
    curvesPerKm: 140,
    maxSpeedKmh: 126,
    riders: 4,
    startHour: 6,
    coast: true,
  },
  {
    date: '2026-11-01',
    distanceKm: 74,
    curvesPerKm: 93,
    maxSpeedKmh: 109,
    riders: 3,
    startHour: 8,
    coast: true,
  },
  {
    date: '2026-11-22',
    distanceKm: 61,
    curvesPerKm: 278,
    maxSpeedKmh: 96,
    riders: 5,
    startHour: 7,
    coast: false,
  },
];
