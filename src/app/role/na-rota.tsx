import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent } from '@/constants/theme';
import { useRouteInfo } from '@/hooks/use-route-info';
import { rainWarning } from '@/lib/along-route';
import { setRidePlan, useRidePlan } from '@/lib/ride-plan';

/** Tudo o que tem no caminho: chuva, radares e postos, com a escolha do ponto de encontro. */
export default function OnRouteScreen() {
  const plan = useRidePlan();
  const { pois, rain, loading, error, isSample } = useRouteInfo(plan);
  const warning = rainWarning(rain);
  const radars = pois.filter((p) => p.kind === 'radar');
  const stations = pois.filter((p) => p.kind === 'posto');
  const startsAt = plan.startsAt ? new Date(plan.startsAt) : null;

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.body}>
        <ThemedText type="smallBold">{plan.title}</ThemedText>
        {startsAt && (
          <ThemedText type="small" themeColor="textSecondary">
            Saída{' '}
            {startsAt.toLocaleDateString('pt-BR', {
              weekday: 'long',
              day: '2-digit',
              month: '2-digit',
            })}{' '}
            às{' '}
            {startsAt.toLocaleTimeString('pt-BR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </ThemedText>
        )}
        {isSample && (
          <ThemedText type="small" themeColor="textSecondary">
            Dados de exemplo. No celular, vêm do OpenStreetMap e do Open-Meteo para a rota real.
          </ThemedText>
        )}
        {!plan.points.length && (
          <ThemedText themeColor="textSecondary">
            Nenhum rolê planejado. Planeje a rota na aba Grupo primeiro.
          </ThemedText>
        )}
        {loading && <ThemedText>Buscando o que tem no caminho…</ThemedText>}
        {error && <ThemedText style={{ color: Accent }}>{error}</ThemedText>}

        <ThemedText type="smallBold" style={styles.h}>
          Previsão de chuva no caminho
        </ThemedText>
        <ThemedView type="backgroundElement" style={[styles.card, warning ? styles.warn : null]}>
          <ThemedText type="smallBold" style={warning ? { color: '#fff' } : undefined}>
            {loading ? 'Buscando a previsão…' : (warning ?? 'Sem chuva prevista no caminho.')}
          </ThemedText>
        </ThemedView>
        {rain.map((r) => (
          <View key={r.km} style={styles.rainRow}>
            <ThemedText type="small" style={styles.rainKm}>
              km {r.km}
            </ThemedText>
            <ThemedText type="small" style={styles.rainHour}>
              {new Date(r.at).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </ThemedText>
            <View style={styles.barBg}>
              <View
                style={[
                  styles.bar,
                  {
                    width: `${r.chance}%`,
                    backgroundColor: r.chance >= 50 ? '#2f7de1' : '#9cc1ef',
                  },
                ]}
              />
            </View>
            <ThemedText type="small" style={styles.rainPct}>
              {r.chance}%
            </ThemedText>
          </View>
        ))}

        <ThemedText type="smallBold" style={styles.h}>
          Radares ({loading ? '…' : radars.length})
        </ThemedText>
        {radars.map((p) => (
          <ThemedView key={p.id} type="backgroundElement" style={styles.row}>
            <View style={styles.radarIcon}>
              <ThemedText type="smallBold" style={{ color: '#111' }}>
                {p.maxSpeedKmh ?? '?'}
              </ThemedText>
            </View>
            <ThemedText style={{ flex: 1 }}>
              km {p.km.toLocaleString('pt-BR')}
              {p.maxSpeedKmh ? ` · limite ${p.maxSpeedKmh} km/h` : ''}
            </ThemedText>
          </ThemedView>
        ))}

        <ThemedText type="smallBold" style={styles.h}>
          Postos ({loading ? '…' : stations.length})
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Toque em um posto para marcar como ponto de encontro do grupo.
        </ThemedText>
        {stations.map((p) => {
          const on = plan.meetingPoint?.latitude === p.latitude && plan.meetingPoint?.longitude === p.longitude;
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                setRidePlan({
                  meetingPoint: {
                    latitude: p.latitude,
                    longitude: p.longitude,
                    name: `${p.name} (km ${p.km})`,
                    kind: 'posto',
                  },
                });
                router.back();
              }}>
              <ThemedView type="backgroundElement" style={[styles.row, on && { borderColor: Accent, borderWidth: 2 }]}>
                <View style={styles.fuelIcon}>
                  <ThemedText type="smallBold" style={{ color: '#fff' }}>
                    P
                  </ThemedText>
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold">{p.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    km {p.km.toLocaleString('pt-BR')}
                  </ThemedText>
                </View>
                <ThemedText type="small" style={{ color: Accent }}>
                  {on ? 'Ponto de encontro' : 'Marcar parada'}
                </ThemedText>
              </ThemedView>
            </Pressable>
          );
        })}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 8 },
  h: { marginTop: 12 },
  card: { borderRadius: 14, padding: 12 },
  warn: { backgroundColor: '#2f7de1' },
  rainRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rainKm: { width: 52 },
  rainHour: { width: 46 },
  rainPct: { width: 40, textAlign: 'right' },
  barBg: { flex: 1, height: 10, borderRadius: 5, backgroundColor: '#0001' },
  bar: { height: 10, borderRadius: 5 },
  row: {
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  radarIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 4,
    borderColor: Accent,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fuelIcon: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#16a37b',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
