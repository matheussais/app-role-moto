import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EventCard } from '@/components/event-card';
import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Icon, type IconName } from '@/components/icon';
import { SectionHeader, Tag } from '@/components/ui';
import { Brand } from '@/constants/brand';
import { useTheme } from '@/hooks/use-theme';
import { Accent, BottomTabInset, Font } from '@/constants/theme';
import { useEvents } from '@/lib/events';
import { setRidePlan } from '@/lib/ride-plan';
import { SAMPLE_FAMOUS_ROUTES, type FamousRoute } from '@/lib/sample-routes';
import { useSport, type FeatureId } from '@/lib/sport';
import { formatDuration, formatKm } from '@/lib/stats';

const SHORTCUTS: { label: string; hint: string; href: Href; icon: IconName; color: string; feature?: FeatureId }[] = [
  {
    label: 'Calendário',
    icon: 'calendar-star',
    color: '#FF6A13',
    hint: 'Rolês e encontros marcados',
    href: '/explorar/eventos',
  },
  {
    label: 'Oficinas',
    icon: 'tools',
    color: '#2F7DE1',
    hint: 'Indicadas pela comunidade',
    href: '/explorar/oficinas',
    feature: 'oficinas',
  },
  {
    label: 'Marketplace',
    icon: 'store-outline',
    color: '#18A957',
    hint: 'Peças e equipamentos',
    href: '/explorar/marketplace',
    feature: 'marketplace',
  },
  {
    label: 'Moto clubes',
    icon: 'shield-account-outline',
    color: '#8A4FD8',
    hint: 'Páginas dos clubes',
    href: '/explorar/clubes',
    feature: 'clubes',
  },
];

/** Explorar: planejar rolê, rotas famosas e a comunidade. */
export default function ExploreScreen() {
  const events = useEvents();
  const sport = useSport();
  const shortcuts = SHORTCUTS.filter((s) => !s.feature || sport.features.includes(s.feature)).map((s) =>
    s.feature === 'clubes' ? { ...s, label: sport.clubs } : s,
  );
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
          <Pressable onPress={() => router.push('/explorar/novo-role')} accessibilityRole="button">
            <View style={styles.planCard}>
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText style={styles.planTitle}>Planejar um rolê</ThemedText>
                <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.7)' }}>
                  Escolha a saída e o destino. Mostramos a rota mais rápida e a com mais curvas.
                </ThemedText>
              </View>
              <View style={styles.planIcon}>
                <Icon name="map-marker-path" size={30} color="#fff" />
              </View>
            </View>
          </Pressable>

          <View style={styles.grid}>
            {shortcuts.map((s) => (
              <Pressable
                key={s.label}
                onPress={() => router.push(s.href)}
                style={styles.tile}
                accessibilityRole="button">
                <ThemedView type="backgroundElement" style={styles.tileInner}>
                  <View style={[styles.tileIcon, { backgroundColor: `${s.color}1F` }]}>
                    <Icon name={s.icon} size={22} color={s.color} />
                  </View>
                  <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                    {s.label}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {s.hint}
                  </ThemedText>
                </ThemedView>
              </Pressable>
            ))}
          </View>

          <SectionHeader
            title="Próximos rolês"
            action="Ver calendário"
            onAction={() => router.push('/explorar/eventos')}
          />
          {events.slice(0, 2).map((e) => (
            <EventCard key={e.id} event={e} />
          ))}

          <SectionHeader title="Rotas famosas" hint="Toque para usar no grupo ou criar um evento" />
          {SAMPLE_FAMOUS_ROUTES.map((r) => (
            <ThemedView key={r.id} type="backgroundElement" style={styles.card}>
              <RouteThumb points={r.points} width={96} height={96} />
              <View style={{ flex: 1, gap: 3 }}>
                {sport.features.includes('curvas') && r.curvesPerKm >= 200 && (
                  <Tag label="MUITA CURVA" color={Brand.danger} />
                )}
                <ThemedText type="smallBold">{r.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {r.region}
                </ThemedText>
                <View style={styles.stats}>
                  <Stat icon="map-marker-distance" text={formatKm(r.distanceKm)} />
                  <Stat icon="clock-outline" text={formatDuration(r.durationMin)} />
                  <Stat icon="sine-wave" text={`${r.curvesPerKm}°/km`} />
                </View>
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

function Stat({ icon, text }: { icon: IconName; text: string }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
      <Icon name={icon} size={15} color={theme.textSecondary} />
      <ThemedText type="small">{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  planCard: {
    backgroundColor: Brand.ink,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  planTitle: { color: '#fff', fontFamily: Font.display, fontSize: 24, lineHeight: 28 },
  planIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stats: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  body: { padding: 16, gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { width: '48%', flexGrow: 1 },
  tileInner: { borderRadius: 20, padding: 14, gap: 2, minHeight: 72 },
  card: { borderRadius: 20, padding: 10, flexDirection: 'row', gap: 12 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  use: { paddingVertical: 6, minHeight: 36, justifyContent: 'center' },
});
