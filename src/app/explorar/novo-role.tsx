import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setRidePlan } from '@/lib/ride-plan';
import { planRouteOptions, type LatLng } from '@/lib/routing';
import { SAMPLE_ROUTE_OPTIONS } from '@/lib/sample-routes';
import { formatDuration, formatKm } from '@/lib/stats';

type Option = {
  label: string;
  distanceKm: number;
  durationMin: number;
  curvesPerKm: number;
  points: [number, number][];
};

async function geocode(text: string): Promise<LatLng> {
  const [hit] = await Location.geocodeAsync(`${text}, Brasil`);
  if (!hit) throw new Error(`Não achei "${text}". Tente com a cidade e o estado.`);
  return { latitude: hit.latitude, longitude: hit.longitude };
}

/** Planejar um rolê: saída, destino e escolha entre a rota mais rápida e as com mais curvas. */
export default function NewRideScreen() {
  const theme = useTheme();
  const [from, setFrom] = useState('São José dos Campos, SP');
  const [to, setTo] = useState('Campos do Jordão, SP');
  const [options, setOptions] = useState<Option[] | null>(null);
  const [chosen, setChosen] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const calc = async () => {
    setBusy(true);
    setError(null);
    try {
      // No navegador não há geocodificação nativa: usa o exemplo já calculado.
      if (Platform.OS === 'web') {
        setOptions(SAMPLE_ROUTE_OPTIONS);
      } else {
        const [a, b] = await Promise.all([geocode(from), geocode(to)]);
        const res = await planRouteOptions(a, b);
        setOptions(
          res.map((r) => ({
            ...r,
            points: r.points.map((p) => [p.latitude, p.longitude] as [number, number]),
          })),
        );
      }
      setChosen(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para calcular a rota.');
    } finally {
      setBusy(false);
    }
  };

  const confirm = async (asEvent = false) => {
    const o = options?.[chosen];
    if (!o) return;
    await setRidePlan({
      title: `Rolê pra ${to.split(',')[0]}`,
      from: from.split(',')[0],
      to: to.split(',')[0],
      distanceKm: o.distanceKm,
      durationMin: o.durationMin,
      curvesPerKm: o.curvesPerKm,
      points: o.points.map(([latitude, longitude]) => ({
        latitude,
        longitude,
      })),
    });
    if (asEvent) router.push('/evento/novo');
    else router.dismissTo('/');
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={styles.body}>
        <ThemedText type="smallBold">Saída</ThemedText>
        <Field value={from} onChangeText={setFrom} placeholder="Cidade ou endereço" />
        <ThemedText type="smallBold">Destino</ThemedText>
        <Field value={to} onChangeText={setTo} placeholder="Cidade ou endereço" />
        <Button label="Calcular rotas" busy={busy} onPress={calc} />
        <ErrorText>{error}</ErrorText>

        {options?.map((o, i) => {
          const on = i === chosen;
          return (
            <Pressable
              key={o.label}
              onPress={() => setChosen(i)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[styles.option, { borderColor: on ? Accent : theme.backgroundSelected }]}>
              <RouteThumb points={o.points} width={110} height={110} color={on ? Accent : '#5b6470'} />
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold" style={on && { color: Accent }}>
                  {o.label}
                </ThemedText>
                <ThemedText type="small">
                  {formatKm(o.distanceKm)} · {formatDuration(o.durationMin)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {o.curvesPerKm}° de curva por km
                </ThemedText>
                <CurveBar value={o.curvesPerKm} />
              </View>
            </Pressable>
          );
        })}
        {options && <Button label="Criar evento e convidar a galera" onPress={() => confirm(true)} />}
        {options && <Button label="Só usar no rolê do grupo" variant="secondary" onPress={() => confirm(false)} />}
        {options && (
          <ThemedText type="small" themeColor="textSecondary">
            Quanto mais graus de curva por km, mais sinuosa a estrada. Reta fica perto de 0; serra passa de 250.
          </ThemedText>
        )}
      </KeyboardAwareScrollView>
    </ThemedView>
  );
}

/** Barra de 0 a 400° por km, para comparar as opções de olho. */
function CurveBar({ value }: { value: number }) {
  const pct = Math.min(100, (value / 400) * 100);
  return (
    <View style={styles.barBg}>
      <View style={[styles.bar, { width: `${pct}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  option: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 2,
    borderRadius: 16,
    padding: 10,
  },
  barBg: { height: 8, borderRadius: 4, backgroundColor: '#0001', marginTop: 4 },
  bar: { height: 8, borderRadius: 4, backgroundColor: Accent },
});
