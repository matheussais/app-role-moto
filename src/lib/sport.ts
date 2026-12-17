// Categoria (esporte) de quem usa o app. A pessoa escolhe no cadastro e o app
// mostra as funções certas para ela. Moto continua sendo o foco principal.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import type { IconName } from '@/components/icon';
import type { VehicleKind } from '@/lib/maintenance';

export type SportId = 'moto' | 'trilha' | 'bike' | 'mtb' | '4x4' | 'carro' | 'caminhada' | 'corrida';

/** Funções do app que podem ligar ou desligar conforme a categoria. */
export type FeatureId =
  | 'mapa'
  | 'rota'
  | 'queda'
  | 'curvas'
  | 'radar'
  | 'pilotagem'
  | 'radio'
  | 'garagem'
  | 'fipe'
  | 'oficinas'
  | 'marketplace'
  | 'clubes'
  | 'semSinal';

export const FEATURES: Record<FeatureId, { label: string; icon: IconName }> = {
  mapa: { label: 'Galera no mapa ao vivo', icon: 'map-marker-radius' },
  rota: { label: 'Rota planejada e quem ficou para trás', icon: 'map-marker-path' },
  queda: { label: 'Detecção de queda com aviso', icon: 'shield-alert-outline' },
  curvas: { label: 'Rotas com mais curvas', icon: 'sine-wave' },
  radar: { label: 'Radares e postos no caminho', icon: 'cctv' },
  pilotagem: { label: 'Tela de botões grandes em movimento', icon: 'speedometer' },
  radio: { label: 'Rádio por voz do comboio', icon: 'radio-handheld' },
  garagem: { label: 'Garagem e manutenções', icon: 'garage-variant' },
  fipe: { label: 'Valor na tabela FIPE', icon: 'cash' },
  oficinas: { label: 'Oficinas da comunidade', icon: 'wrench-outline' },
  marketplace: { label: 'Marketplace de peças e equipamentos', icon: 'storefront-outline' },
  clubes: { label: 'Clubes e grupos da região', icon: 'account-group-outline' },
  semSinal: { label: 'Aviso de trecho sem sinal', icon: 'signal-off' },
};

export type Sport = {
  id: SportId;
  label: string;
  hint: string;
  icon: IconName;
  /** Como chamar o veículo ou equipamento ("moto", "bike"…). */
  vehicle: string;
  /** Artigo do veículo: "a moto", "o carro". */
  art: 'a' | 'o';
  /** Tipo de veículo da garagem. */
  kind: VehicleKind;
  /** Nome da aba da garagem. */
  garage: string;
  /** Como chamar a atividade ("rolê", "pedal"…). */
  activity: string;
  /** Nome dos clubes ("Moto clubes", "Equipes"…). */
  clubs: string;
  features: FeatureId[];
};

const ALL: FeatureId[] = Object.keys(FEATURES) as FeatureId[];
const without = (...ids: FeatureId[]) => ALL.filter((f) => !ids.includes(f));

export const SPORTS: Sport[] = [
  {
    id: 'moto',
    label: 'Moto',
    hint: 'Rolês de estrada e viagens',
    icon: 'motorbike',
    vehicle: 'moto',
    art: 'a',
    kind: 'moto',
    garage: 'Garagem',
    activity: 'rolê',
    clubs: 'Moto clubes',
    features: without('semSinal'),
  },
  {
    id: 'trilha',
    label: 'Trilha de moto',
    hint: 'Off-road e enduro',
    icon: 'terrain',
    vehicle: 'moto',
    art: 'a',
    kind: 'moto',
    garage: 'Garagem',
    activity: 'trilha',
    clubs: 'Equipes de trilha',
    features: without('curvas', 'radar'),
  },
  {
    id: 'bike',
    label: 'Ciclismo',
    hint: 'Pedal de estrada e pelotão',
    icon: 'bike',
    vehicle: 'bike',
    art: 'a',
    kind: 'bike',
    garage: 'Bicicletário',
    activity: 'pedal',
    clubs: 'Equipes de pedal',
    features: without('radar', 'fipe', 'semSinal'),
  },
  {
    id: 'mtb',
    label: 'Mountain bike',
    hint: 'Trilhas de bike',
    icon: 'bike-fast',
    vehicle: 'bike',
    art: 'a',
    kind: 'bike',
    garage: 'Bicicletário',
    activity: 'pedal',
    clubs: 'Equipes de MTB',
    features: without('curvas', 'radar', 'fipe', 'pilotagem'),
  },
  {
    id: '4x4',
    label: 'Jipe e 4x4',
    hint: 'Comboios de trilha',
    icon: 'jeepney',
    vehicle: 'carro',
    art: 'o',
    kind: 'carro',
    garage: 'Garagem',
    activity: 'trilha',
    clubs: 'Jipe clubes',
    features: without('curvas', 'radar', 'queda'),
  },
  {
    id: 'carro',
    label: 'Carros',
    hint: 'Encontros e viagens em comboio',
    icon: 'car-sports',
    vehicle: 'carro',
    art: 'o',
    kind: 'carro',
    garage: 'Garagem',
    activity: 'rolê',
    clubs: 'Clubes de carro',
    features: without('queda', 'semSinal'),
  },
  {
    id: 'caminhada',
    label: 'Caminhada',
    hint: 'Trekking e trilhas a pé',
    icon: 'hiking',
    vehicle: 'equipamento',
    art: 'o',
    kind: 'equipamento',
    garage: 'Equipamento',
    activity: 'caminhada',
    clubs: 'Grupos de trekking',
    features: ['mapa', 'rota', 'queda', 'radio', 'semSinal', 'marketplace', 'clubes'],
  },
  {
    id: 'corrida',
    label: 'Corrida',
    hint: 'Grupos de corrida de rua',
    icon: 'run-fast',
    vehicle: 'tênis',
    art: 'o',
    kind: 'equipamento',
    garage: 'Equipamento',
    activity: 'treino',
    clubs: 'Assessorias e grupos',
    features: ['mapa', 'rota', 'queda', 'garagem', 'marketplace', 'clubes'],
  },
];

/** "sua moto", "seu carro". */
export const my = (s: Sport) => `${s.art === 'a' ? 'sua' : 'seu'} ${s.vehicle}`;
/** "da moto", "do carro". */
export const ofThe = (s: Sport) => `d${s.art} ${s.vehicle}`;

export function getSport(id: SportId | null | undefined): Sport {
  return SPORTS.find((s) => s.id === id) ?? SPORTS[0];
}

// ---- Escolha guardada no celular (e no perfil, quando o Supabase estiver ligado) ----

const KEY = 'categoria-v1';
type State = { loaded: boolean; id: SportId | null };
let state: State = { loaded: false, id: null };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

AsyncStorage.getItem(KEY)
  .then((raw) => {
    state = { loaded: true, id: (raw as SportId | null) ?? null };
    emit();
  })
  .catch(() => {
    state = { ...state, loaded: true };
    emit();
  });

export function setSport(id: SportId | null) {
  state = { loaded: true, id };
  emit();
  if (id) AsyncStorage.setItem(KEY, id).catch(() => {});
  else AsyncStorage.removeItem(KEY).catch(() => {});
}

function useSportState(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

/** Categoria escolhida (ou null se a pessoa ainda não escolheu). */
export function useSportChoice() {
  return useSportState();
}

/** Categoria atual, com moto como padrão. */
export function useSport(): Sport {
  return getSport(useSportState().id);
}

export function useHasFeature(f: FeatureId): boolean {
  return useSport().features.includes(f);
}
