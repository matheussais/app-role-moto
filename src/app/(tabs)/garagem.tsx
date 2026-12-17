import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent, BottomTabInset } from '@/constants/theme';
import { fipeQuote, parseFipePrice } from '@/lib/fipe';
import { loadGarage, saveBike, type Bike, type Garage } from '@/lib/garage';
import {
  SERVICE_LABEL,
  describeDue,
  dueStatus,
  formatBRL,
  sortByUrgency,
  totalSpent,
  type DueStatus,
} from '@/lib/maintenance';

const LEVEL_COLOR: Record<DueStatus['level'], string> = {
  vencido: Accent,
  'em-breve': '#e08a12',
  'sem-registro': '#8b9098',
  ok: '#16a37b',
};
const LEVEL_LABEL: Record<DueStatus['level'], string> = {
  vencido: 'Vencido',
  'em-breve': 'Em breve',
  'sem-registro': 'Sem registro',
  ok: 'Em dia',
};

export default function GarageScreen() {
  const [garage, setGarage] = useState<Garage | null>(null);
  const [kmText, setKmText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fipeBusy, setFipeBusy] = useState(false);

  const reload = useCallback(() => {
    loadGarage()
      .then(setGarage)
      .catch(() => setError('Não deu para carregar a garagem.'));
  }, []);
  useFocusEffect(reload);

  if (!garage) return <ThemedView style={{ flex: 1 }} />;
  const bike = garage.bikes[0];

  if (!bike) {
    return (
      <ThemedView style={{ flex: 1 }}>
        <SafeAreaView edges={['top']} style={styles.body}>
          <ThemedText type="subtitle">Garagem</ThemedText>
          <ThemedText themeColor="textSecondary">
            Cadastre sua moto para acompanhar troca de óleo, revisões e o valor na tabela FIPE.
          </ThemedText>
          <Button label="Cadastrar minha moto" onPress={() => router.push('/garagem/moto-nova')} />
        </SafeAreaView>
      </ThemedView>
    );
  }

  const records = garage.records.filter((r) => r.bikeId === bike.id);
  const statuses = sortByUrgency(bike.intervals.map((i) => dueStatus(i, records, bike.odometerKm)));
  const history = [...records].sort((a, b) => b.date.localeCompare(a.date));

  const updateKm = async () => {
    const km = Number(kmText.replace(/\D/g, ''));
    if (!km || km < bike.odometerKm) {
      setError(`Digite um km maior que ${bike.odometerKm.toLocaleString('pt-BR')}.`);
      return;
    }
    setError(null);
    await saveBike({ ...bike, odometerKm: km });
    setKmText('');
    reload();
  };

  const refreshFipe = async (b: Bike) => {
    if (!b.fipe) return router.push('/garagem/moto-nova');
    setFipeBusy(true);
    setError(null);
    try {
      const q = await fipeQuote(b.fipe.brandId, b.fipe.modelId, b.fipe.yearId);
      const price = parseFipePrice(q.price);
      if (price) await saveBike({ ...b, fipe: { ...b.fipe, price, reference: q.referenceMonth } });
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para consultar a FIPE.');
    } finally {
      setFipeBusy(false);
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: BottomTabInset + 24 }]}>
          <ThemedText type="subtitle">Garagem</ThemedText>

          <ThemedView type="backgroundElement" style={[styles.card, { borderLeftColor: bike.color, borderLeftWidth: 6 }]}>
            <ThemedText style={styles.bikeName}>
              {bike.brand} {bike.model}
            </ThemedText>
            <ThemedText themeColor="textSecondary">
              {bike.year}
              {bike.nickname ? ` · "${bike.nickname}"` : ''}
            </ThemedText>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <ThemedText type="small" themeColor="textSecondary">
                  Hodômetro
                </ThemedText>
                <ThemedText style={styles.big}>{bike.odometerKm.toLocaleString('pt-BR')} km</ThemedText>
              </View>
              <Pressable style={{ flex: 1 }} onPress={() => refreshFipe(bike)} accessibilityRole="button">
                <ThemedText type="small" themeColor="textSecondary">
                  Tabela FIPE
                </ThemedText>
                <ThemedText style={styles.big}>
                  {fipeBusy ? 'Consultando…' : bike.fipe ? formatBRL(bike.fipe.price) : 'Consultar'}
                </ThemedText>
                {bike.fipe && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {bike.fipe.reference}
                  </ThemedText>
                )}
              </Pressable>
            </View>
            <View style={styles.row}>
              <Field
                value={kmText}
                onChangeText={setKmText}
                placeholder="Atualizar km"
                keyboardType="number-pad"
                accessibilityLabel="Km atual"
                style={{ flex: 1, minWidth: 0, width: 0 }}
              />
              <Button label="Salvar" variant="secondary" disabled={!kmText} onPress={updateKm} />
            </View>
            <ErrorText>{error}</ErrorText>
          </ThemedView>

          <View style={styles.row}>
            <ThemedText type="smallBold" style={{ flex: 1 }}>
              Manutenção
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              Gasto total {formatBRL(totalSpent(records))}
            </ThemedText>
          </View>
          {statuses.map((s) => (
            <ThemedView key={s.type} type="backgroundElement" style={styles.item}>
              <View style={[styles.dot, { backgroundColor: LEVEL_COLOR[s.level] }]} />
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">{SERVICE_LABEL[s.type]}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {describeDue(s)}
                </ThemedText>
              </View>
              <ThemedText type="smallBold" style={{ color: LEVEL_COLOR[s.level] }}>
                {LEVEL_LABEL[s.level]}
              </ThemedText>
            </ThemedView>
          ))}
          <Button
            label="Registrar manutenção"
            onPress={() => router.push({ pathname: '/garagem/manutencao', params: { bikeId: bike.id } })}
          />

          <ThemedText type="smallBold" style={{ marginTop: 8 }}>
            Histórico
          </ThemedText>
          {history.map((r) => (
            <View key={r.id} style={styles.hist}>
              <ThemedText type="small" style={{ flex: 1 }}>
                {r.date.split('-').reverse().join('/')} · {SERVICE_LABEL[r.type]}
                {r.shop ? ` · ${r.shop}` : ''}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {r.odometerKm.toLocaleString('pt-BR')} km{r.costBRL ? ` · ${formatBRL(r.costBRL)}` : ''}
              </ThemedText>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  card: { borderRadius: 18, padding: 14, gap: 8 },
  bikeName: { fontSize: 22, fontWeight: '700', lineHeight: 28 },
  big: { fontSize: 20, fontWeight: '700', lineHeight: 26 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  item: { borderRadius: 14, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  hist: { flexDirection: 'row', gap: 8, paddingVertical: 6 },
});
