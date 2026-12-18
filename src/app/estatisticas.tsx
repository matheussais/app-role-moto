import { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { addFuelLog, averageKmPerLiter, costPerKm, loadFuelLogs, monthlyStats, type FuelLog } from '@/lib/fuel';
import { loadGarage, type Bike } from '@/lib/garage';
import { formatBRL, todayISO, totalSpent, type MaintenanceRecord } from '@/lib/maintenance';

/** Estatísticas da moto: km por mês, gasto com combustível, consumo e manutenção. */
export default function StatsScreen() {
  const [bike, setBike] = useState<Bike | null>(null);
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [logs, setLogs] = useState<FuelLog[]>([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    loadGarage().then(async (g) => {
      const b = g.bikes[0] ?? null;
      setBike(b);
      setRecords(g.records.filter((r) => r.bikeId === b?.id));
      if (b) setLogs(await loadFuelLogs(b.id));
    });
  }, []);

  if (!bike) {
    return (
      <ThemedView style={styles.empty}>
        <ThemedText>Cadastre sua moto na Garagem para ver as estatísticas.</ThemedText>
      </ThemedView>
    );
  }

  const months = monthlyStats(logs);
  const maxKm = Math.max(1, ...months.map((m) => m.km));
  const kml = averageKmPerLiter(logs);
  const perKm = costPerKm(logs);
  const fuel6m = months.reduce((s, m) => s + m.fuelBRL, 0);
  const km6m = months.reduce((s, m) => s + m.km, 0);
  const sinceYear = new Date();
  sinceYear.setFullYear(sinceYear.getFullYear() - 1);
  const maintYear = totalSpent(records.filter((r) => new Date(r.date) >= sinceYear));

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled">
        <ThemedText type="smallBold">
          {bike.brand} {bike.model} {bike.year}
          {bike.nickname ? ` · ${bike.nickname}` : ''}
        </ThemedText>

        <View style={styles.tiles}>
          <Tile value={`${km6m.toLocaleString('pt-BR')} km`} label="rodados em 6 meses" />
          <Tile value={kml ? `${kml.toLocaleString('pt-BR')} km/l` : '—'} label="consumo médio" />
          <Tile value={formatBRL(fuel6m)} label="combustível em 6 meses" />
          <Tile
            value={
              perKm
                ? `R$ ${perKm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/km`
                : '—'
            }
            label="custo de combustível"
          />
        </View>

        <ThemedText type="smallBold" style={{ marginTop: 6 }}>
          Km por mês
        </ThemedText>
        <ThemedView type="backgroundElement" style={styles.chart}>
          {months.map((m) => (
            <View
              key={m.month}
              style={styles.col}
              accessibilityLabel={`${m.label}: ${m.km} km, ${formatBRL(m.fuelBRL)}`}>
              <ThemedText type="small" style={styles.colValue}>
                {m.km ? m.km.toLocaleString('pt-BR') : ''}
              </ThemedText>
              <View style={[styles.bar, { height: Math.max(2, (m.km / maxKm) * 120) }]} />
              <ThemedText type="small" themeColor="textSecondary">
                {m.label}
              </ThemedText>
            </View>
          ))}
        </ThemedView>

        <ThemedText type="smallBold" style={{ marginTop: 6 }}>
          Gasto por mês
        </ThemedText>
        {months.map((m) => (
          <View key={m.month} style={styles.line}>
            <ThemedText type="small" style={{ width: 40, textTransform: 'capitalize' }}>
              {m.label}
            </ThemedText>
            <ThemedText type="small" style={{ flex: 1 }}>
              {m.liters.toLocaleString('pt-BR')} L
            </ThemedText>
            <ThemedText type="smallBold">{formatBRL(m.fuelBRL)}</ThemedText>
          </View>
        ))}
        <View style={styles.line}>
          <ThemedText type="small" style={{ flex: 1 }}>
            Manutenção nos últimos 12 meses
          </ThemedText>
          <ThemedText type="smallBold">{formatBRL(maintYear)}</ThemedText>
        </View>

        {adding ? (
          <FuelForm
            bike={bike}
            lastKm={logs[logs.length - 1]?.odometerKm ?? bike.odometerKm}
            onSaved={(l) => {
              setLogs((prev) => [...prev, l]);
              setAdding(false);
            }}
            onCancel={() => setAdding(false)}
          />
        ) : (
          <Button label="Registrar abastecimento" onPress={() => setAdding(true)} />
        )}
      </KeyboardAwareScrollView>
    </ThemedView>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.tile}>
      <ThemedText type="smallBold" style={{ fontSize: 18 }}>
        {value}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </ThemedView>
  );
}

function FuelForm({
  bike,
  lastKm,
  onSaved,
  onCancel,
}: {
  bike: Bike;
  lastKm: number;
  onSaved: (l: FuelLog) => void;
  onCancel: () => void;
}) {
  const [km, setKm] = useState('');
  const [liters, setLiters] = useState('');
  const [total, setTotal] = useState('');
  const [full, setFull] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const num = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));
  const save = async () => {
    const odo = num(km);
    if (!odo || odo < lastKm)
      return setError(`O hodômetro precisa ser maior que ${lastKm.toLocaleString('pt-BR')} km.`);
    if (!num(liters) || !num(total)) return setError('Coloque litros e valor pago.');
    try {
      const log = await addFuelLog({
        bikeId: bike.id,
        date: todayISO(),
        odometerKm: odo,
        liters: num(liters),
        totalBRL: num(total),
        fullTank: full,
      });
      onSaved(log);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para salvar.');
    }
  };
  return (
    <ThemedView type="backgroundElement" style={styles.form}>
      <ThemedText type="smallBold">Abastecimento de hoje</ThemedText>
      <Field
        value={km}
        onChangeText={setKm}
        placeholder={`Hodômetro (último: ${lastKm.toLocaleString('pt-BR')})`}
        keyboardType="number-pad"
      />
      <Field value={liters} onChangeText={setLiters} placeholder="Litros" keyboardType="decimal-pad" />
      <Field value={total} onChangeText={setTotal} placeholder="Valor pago (R$)" keyboardType="decimal-pad" />
      <View style={styles.line}>
        <ThemedText style={{ flex: 1 }}>Encheu o tanque</ThemedText>
        <Switch value={full} onValueChange={setFull} trackColor={{ true: Accent }} />
      </View>
      <ErrorText>{error}</ErrorText>
      <Button label="Salvar" onPress={save} />
      <Button label="Cancelar" variant="secondary" onPress={onCancel} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48%', flexGrow: 1, borderRadius: 14, padding: 12, gap: 2 },
  chart: {
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    minHeight: 180,
  },
  col: { flex: 1, alignItems: 'center', gap: 4, justifyContent: 'flex-end' },
  colValue: { fontSize: 11 },
  bar: { width: '70%', borderRadius: 6, backgroundColor: Accent },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  form: { borderRadius: 16, padding: 12, gap: 8 },
});
