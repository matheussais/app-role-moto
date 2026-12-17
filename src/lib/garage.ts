// Garagem: motos da pessoa e histórico de manutenção.
// Com Supabase configurado, salva no banco; no modo demonstração, só no celular.
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  BICYCLE_INTERVALS,
  DEFAULT_INTERVALS,
  todayISO,
  type MaintenanceRecord,
  type ServiceInterval,
  type VehicleKind,
} from './maintenance';
import { supabase } from './supabase';

export type Bike = {
  id: string;
  /** Moto (padrão), bicicleta, carro ou equipamento. */
  kind?: VehicleKind;
  brand: string;
  model: string;
  year: number;
  nickname: string | null;
  color: string;
  odometerKm: number;
  /** Última consulta à FIPE, guardada para não consultar toda vez. */
  fipe: { code: string; brandId: string; modelId: string; yearId: string; price: number; reference: string } | null;
  intervals: ServiceInterval[];
};

export type Garage = { bikes: Bike[]; records: MaintenanceRecord[] };

const KEY = 'garagem-v1';
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Exemplo inicial: a ZX-6R 2013 do Matheus, com manutenções de exemplo. */
function demoGarage(): Garage {
  const bike: Bike = {
    id: 'zx6r',
    brand: 'Kawasaki',
    model: 'Ninja ZX-6R 636',
    year: 2013,
    nickname: 'Verdinha',
    color: '#3aa335',
    odometerKm: 41250,
    fipe: null,
    intervals: DEFAULT_INTERVALS,
  };
  const bicycle: Bike = {
    id: 'tarmac',
    kind: 'bike',
    brand: 'Specialized',
    model: 'Tarmac SL7',
    year: 2022,
    nickname: null,
    color: '#C8102E',
    odometerKm: 8420,
    fipe: null,
    intervals: BICYCLE_INTERVALS,
  };
  const r = (
    type: MaintenanceRecord['type'],
    date: string,
    km: number,
    cost: number,
    shop: string | null,
    bikeId = bike.id,
  ) => ({
    id: newId(),
    bikeId,
    type,
    date,
    odometerKm: km,
    costBRL: cost,
    shop,
    notes: null,
  });
  return {
    bikes: [bike, bicycle],
    records: [
      r('oleo', '2026-12-01', 8200, 0, null, bicycle.id),
      r('relacao', '2026-05-20', 5100, 690, 'Pedal Bike Shop', bicycle.id),
      r('pneu-traseiro', '2026-08-02', 6300, 420, null, bicycle.id),
      r('revisao', '2026-02-10', 3900, 250, 'Pedal Bike Shop', bicycle.id),
      r('oleo', '2026-06-10', 35600, 420, 'Moto Peças Centro'),
      r('filtro-oleo', '2026-06-10', 35600, 90, 'Moto Peças Centro'),
      r('relacao', '2025-11-02', 30100, 1350, null),
      r('pneu-traseiro', '2026-03-22', 38000, 1600, null),
      r('freio', '2025-08-15', 27500, 380, null),
    ],
  };
}

export async function loadGarage(): Promise<Garage> {
  if (supabase) return loadRemote();
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Garage;
  } catch {}
  const g = demoGarage();
  await saveLocal(g);
  return g;
}

async function saveLocal(g: Garage) {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(g));
  } catch {}
}

export async function saveBike(input: Omit<Bike, 'id'> & { id?: string }): Promise<Bike> {
  const bike: Bike = { ...input, id: input.id ?? newId() };
  if (supabase) {
    await upsertRemoteBike(bike);
    return bike;
  }
  const g = await loadGarage();
  g.bikes = [...g.bikes.filter((b) => b.id !== bike.id), bike];
  await saveLocal(g);
  return bike;
}

export async function addRecord(input: Omit<MaintenanceRecord, 'id'>): Promise<MaintenanceRecord> {
  const rec = { ...input, id: newId() };
  if (supabase) {
    const { data, error } = await supabase
      .from('maintenance_records')
      .insert({
        motorcycle_id: rec.bikeId,
        type: rec.type,
        done_on: rec.date,
        odometer_km: rec.odometerKm,
        cost_brl: rec.costBRL,
        shop: rec.shop,
        notes: rec.notes,
      })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    rec.id = data.id;
  } else {
    const g = await loadGarage();
    g.records = [...g.records, rec];
    await saveLocal(g);
  }
  // Um serviço com km maior que o hodômetro atualiza o hodômetro.
  const g = await loadGarage();
  const bike = g.bikes.find((b) => b.id === rec.bikeId);
  if (bike && rec.odometerKm > bike.odometerKm) await saveBike({ ...bike, odometerKm: rec.odometerKm });
  return rec;
}

export async function deleteRecord(id: string) {
  if (supabase) {
    await supabase.from('maintenance_records').delete().eq('id', id);
    return;
  }
  const g = await loadGarage();
  g.records = g.records.filter((r) => r.id !== id);
  await saveLocal(g);
}

export const emptyRecord = (bike: Bike): Omit<MaintenanceRecord, 'id'> => ({
  bikeId: bike.id,
  type: 'oleo',
  date: todayISO(),
  odometerKm: bike.odometerKm,
  costBRL: null,
  shop: null,
  notes: null,
});

// ---- Supabase ----

type BikeRow = {
  id: string;
  brand: string;
  model: string;
  year: number | null;
  nickname: string | null;
  color: string;
  odometer_km: number;
  fipe: Bike['fipe'];
  service_intervals: ServiceInterval[] | null;
};

type RecordRow = {
  id: string;
  motorcycle_id: string;
  type: MaintenanceRecord['type'];
  done_on: string;
  odometer_km: number;
  cost_brl: number | null;
  shop: string | null;
  notes: string | null;
};

async function loadRemote(): Promise<Garage> {
  const client = supabase!;
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) return { bikes: [], records: [] };
  const { data: bikes, error } = await client.from('motorcycles').select('*').eq('owner_id', auth.user.id);
  if (error) throw new Error(error.message);
  const ids = (bikes ?? []).map((b) => b.id);
  const { data: recs } = ids.length
    ? await client.from('maintenance_records').select('*').in('motorcycle_id', ids)
    : { data: [] };
  return {
    bikes: ((bikes ?? []) as BikeRow[]).map((b) => ({
      id: b.id,
      brand: b.brand,
      model: b.model,
      year: b.year ?? 0,
      nickname: b.nickname,
      color: b.color,
      odometerKm: b.odometer_km,
      fipe: b.fipe,
      intervals: b.service_intervals ?? DEFAULT_INTERVALS,
    })),
    records: ((recs ?? []) as RecordRow[]).map((r) => ({
      id: r.id,
      bikeId: r.motorcycle_id,
      type: r.type,
      date: r.done_on,
      odometerKm: r.odometer_km,
      costBRL: r.cost_brl,
      shop: r.shop,
      notes: r.notes,
    })),
  };
}

async function upsertRemoteBike(b: Bike) {
  const client = supabase!;
  const { data: auth } = await client.auth.getUser();
  if (!auth.user) throw new Error('Entre na sua conta primeiro.');
  const row = {
    owner_id: auth.user.id,
    brand: b.brand,
    model: b.model,
    year: b.year,
    nickname: b.nickname,
    color: b.color,
    odometer_km: b.odometerKm,
    fipe: b.fipe,
    service_intervals: b.intervals,
  };
  const isNew = !/^[0-9a-f-]{36}$/.test(b.id);
  const { data, error } = isNew
    ? await client.from('motorcycles').insert(row).select('id').single()
    : await client.from('motorcycles').update(row).eq('id', b.id).select('id').single();
  if (error) throw new Error(error.message);
  b.id = data.id;
}
