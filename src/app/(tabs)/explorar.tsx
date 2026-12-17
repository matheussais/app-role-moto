import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EventCard } from '@/components/event-card';
import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui';
import { Accent, BottomTabInset } from '@/constants/theme';
import { useEvents } from '@/lib/events';
import { setRidePlan } from '@/lib/ride-plan';
import { SAMPLE_FAMOUS_ROUTES, type FamousRoute } from '@/lib/sample-routes';
import { formatDuration, formatKm } from '@/lib/stats';

const SHORTCUTS: { label: string; hint: string; href: Href }[] = [
  {
    label: 'Calendário',
    hint: 'Rolês e encontros marcados',
    href: '/explorar/eventos',
  },
  {
    label: 'Oficinas',
    hint: 'Indicadas pela comunidade',
    href: '/explorar/oficinas',
  },
  {
    label: 'Marketplace',
    hint: 'Peças e equipamentos',
    href: '/explorar/marketplace',
  },
  {
    label: 'Moto clubes',
    hint: 'Páginas dos clubes',
    href: '/explorar/clubes',
  },
];

/** Explorar: planejar rolê, rotas famosas e a comunidade. */
export default function ExploreScreen() {
  const events = useEvents();
  const applyRoute = (r: FamousRoute) => {
    setRidePlan({
      title: r.name,
      from: r.from,
      to: r.to,
      distanceKm: r.distanceKm,
      durationMin: r.durationMin,
      curvesPerKm: r.curvesPerKm,
      points: r.points.map(([latitude, longitude]) => ({
        latitude,
        longitude,
      })),
    });
    router.navigate('/');
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: BottomTabInset + 24 }]}>
          <ThemedText type="subtitle">Explorar</ThemedText>
          <Button label="Planejar um rolê" onPress={() => router.push('/explorar/novo-role')} />

          <View style={styles.grid}>
            {SHORTCUTS.map((s) => (
              <Pressable
                key={s.label}
                onPress={() => router.push(s.href)}
                style={styles.tile}
                accessibilityRole="button">
                <ThemedView type="backgroundElement" style={styles.tileInner}>
                  <ThemedText type="smallBold">{s.label}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {s.hint}
                  </ThemedText>
                </ThemedView>
              </Pressable>
            ))}
          </View>

          <View style={styles.row}>
            <ThemedText type="smallBold">Próximos rolês</ThemedText>
            <Pressable onPress={() => router.push('/explorar/eventos')} accessibilityRole="button">
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Ver calendário
              </ThemedText>
            </Pressable>
          </View>
          {events.slice(0, 2).map((e) => (
            <EventCard key={e.id} event={e} />
          ))}

          <ThemedText type="smallBold" style={{ marginTop: 6 }}>
            Rotas famosas
          </ThemedText>
          {SAMPLE_FAMOUS_ROUTES.map((r) => (
            <ThemedView key={r.id} type="backgroundElement" style={styles.card}>
              <RouteThumb points={r.points} width={96} height={96} />
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold">{r.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {r.region}
                </ThemedText>
                <ThemedText type="small">
                  {formatKm(r.distanceKm)} · {formatDuration(r.durationMin)} · {r.curvesPerKm}° de curva por km
                </ThemedText>
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/evento/novo',
                        params: { rota: r.id },
                      })
                    }
                    accessibilityRole="button"
                    style={styles.use}>
                    <ThemedText type="smallBold" style={{ color: Accent }}>
                      Criar evento
                    </ThemedText>
                  </Pressable>
                  <Pressable onPress={() => applyRoute(r)} accessibilityRole="button" style={styles.use}>
                    <ThemedText type="smallBold" style={{ color: Accent }}>
                      Usar no grupo
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            </ThemedView>
          ))}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48%', flexGrow: 1 },
  tileInner: { borderRadius: 14, padding: 12, gap: 2, minHeight: 72 },
  card: { borderRadius: 16, padding: 10, flexDirection: 'row', gap: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  use: { paddingVertical: 6, minHeight: 36, justifyContent: 'center' },
});
