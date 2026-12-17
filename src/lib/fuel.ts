// Abastecimentos e quilômetros por mês, para as estatísticas da moto.
// Modo demonstração: guardado no celular. Com Supabase: tabela `fuel_logs`.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from './supabase';

export type FuelLog = {
  id: string;
  bikeId: string;
  date: string; // AAAA-MM-DD
  odometerKm: number;
  liters: number;
  totalBRL: number;
  /** Encheu o tanque? Só tanque cheio entra na conta de consumo. */
  fullTank: boolean;
};

const KEY = 'abastecimentos-v1';
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Seis meses de exemplo da ZX-6R: ~17 km/l, gasolina a ~R$ 6,30. */
function demoLogs(bikeId: string): FuelLog[] {
  const out: FuelLog[] = [];
  let km = 37200;
  const start = new Date();
  start.setMonth(start.getMonth() - 6);
  for (let i = 0; i < 22; i++) {
    const d = new Date(start.getTime() + i * 8.3 * 86_400_000);
    const ran = 210 + ((i * 37) % 90);
    km += ran;
    const liters = Math.round((ran / (16.2 + ((i * 7) % 12) / 10)) * 10) / 10;
    out.push({
      id: `demo-${i}`,
      bikeId,
      date: d.toISOString().slice(0, 10),
      odometerKm: km,
      liters,
      totalBRL: Math.round(liters * (6.19 + (i % 4) * 0.06) * 100) / 100,
      fullTank: true,
    });
  }
  return out;
}

export async function loadFuelLogs(bikeId: string): Promise<FuelLog[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('fuel_logs')
      .select('id, motorcycle_id, date, odometer_km, liters, total_brl, full_tank')
      .eq('motorcycle_id', bikeId)
      .order('odometer_km');
    if (error) throw new Error(error.message);
    return (data ?? []).map((r) => ({
      id: r.id,
      bikeId: r.motorcycle_id,
      date: r.date,
      odometerKm: r.odometer_km,
      liters: r.liters,
      totalBRL: r.total_brl,
      fullTank: r.full_tank,
    }));
  }
  const raw = await AsyncStorage.getItem(KEY);
  const all: FuelLog[] = raw ? JSON.parse(raw) : demoLogs(bikeId);
  return all.filter((l) => l.bikeId === bikeId).sort((a, b) => a.odometerKm - b.odometerKm);
}

export async function addFuelLog(input: Omit<FuelLog, 'id'>): Promise<FuelLog> {
  if (supabase) {
    const { data, error } = await supabase
      .from('fuel_logs')
      .insert({
        motorcycle_id: input.bikeId,
        date: input.date,
        odometer_km: input.odometerKm,
        liters: input.liters,
        total_brl: input.totalBRL,
        full_tank: input.fullTank,
      })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    return { ...input, id: data.id };
  }
  const raw = await AsyncStorage.getItem(KEY);
  const all: FuelLog[] = raw ? JSON.parse(raw) : demoLogs(input.bikeId);
  const log = { ...input, id: newId() };
  await AsyncStorage.setItem(KEY, JSON.stringify([...all, log]));
  return log;
}

export type MonthStat = {
  month: string;
  label: string;
  km: number;
  fuelBRL: number;
  liters: number;
};

/** Km rodados e gasto com combustível por mês, a partir do hodômetro de cada abastecimento. */
export function monthlyStats(logs: FuelLog[], months = 6, now = new Date()): MonthStat[] {
  const keys: MonthStat[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push({
      month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      km: 0,
      fuelBRL: 0,
      liters: 0,
    });
  }
  const sorted = [...logs].sort((a, b) => a.odometerKm - b.odometerKm);
  sorted.forEach((l, i) => {
    const m = keys.find((k) => k.month === l.date.slice(0, 7));
    if (!m) return;
    m.fuelBRL += l.totalBRL;
    m.liters += l.liters;
    if (i > 0) m.km += l.odometerKm - sorted[i - 1].odometerKm;
  });
  return keys.map((k) => ({
    ...k,
    fuelBRL: Math.round(k.fuelBRL * 100) / 100,
    liters: Math.round(k.liters * 10) / 10,
  }));
}

/** Consumo médio (km/l) entre tanques cheios. */
export function averageKmPerLiter(logs: FuelLog[]): number | null {
  const full = [...logs].filter((l) => l.fullTank).sort((a, b) => a.odometerKm - b.odometerKm);
  if (full.length < 2) return null;
  const km = full[full.length - 1].odometerKm - full[0].odometerKm;
  const liters = full.slice(1).reduce((s, l) => s + l.liters, 0);
  return liters > 0 ? Math.round((km / liters) * 10) / 10 : null;
}

/** Quanto custa cada km rodado só de combustível. */
export function costPerKm(logs: FuelLog[]): number | null {
  const sorted = [...logs].sort((a, b) => a.odometerKm - b.odometerKm);
  if (sorted.length < 2) return null;
  const km = sorted[sorted.length - 1].odometerKm - sorted[0].odometerKm;
  const spent = sorted.slice(1).reduce((s, l) => s + l.totalBRL, 0);
  return km > 0 ? spent / km : null;
}
