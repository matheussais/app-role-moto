import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { EmptyState } from '@/components/ui';
import { GroupMap } from '@/components/group-map';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Brand } from '@/constants/brand';
import { Accent, BottomTabInset, Font } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useGroupPositions } from '@/hooks/use-group-positions';
import { useRouteInfo } from '@/hooks/use-route-info';
import { rainWarning } from '@/lib/along-route';
import { useActiveGroup } from '@/hooks/use-active-group';
import { useAuth } from '@/lib/auth';
import { useRidePlan } from '@/lib/ride-plan';
import { useSport } from '@/lib/sport';
import { ME } from '@/lib/sample-data';
import { useSettings } from '@/lib/settings';
import { distanceKm, formatDuration, formatKm, ridersFarBehind } from '@/lib/stats';

/** Distância a partir da qual alguém conta como "ficou para trás". */
const BEHIND_LIMIT_KM = 2;

export default function GroupLiveScreen() {
  const theme = useTheme();
  const plan = useRidePlan();
  const sport = useSport();
  const group = useActiveGroup();
  const myId = useAuth().userId ?? ME.id;
  const riders = group.riders;
  const positions = useGroupPositions(
    group.groupId ?? '',
    riders.map((r) => r.id),
  );
  const [focusId, setFocusId] = useState<string | null>(null);
  const { pois, rain } = useRouteInfo(plan);
  const rainText = rainWarning(rain);
  const radars = pois.filter((p) => p.kind === 'radar').length;
  const stations = pois.filter((p) => p.kind === 'posto').length;
  const { autoRideMode } = useSettings();

  const behind = ridersFarBehind(positions, BEHIND_LIMIT_KM);
  const me = positions.find((p) => p.userId === myId);

  // Modo pilotagem automático: abre uma vez quando a moto passa de 20 km/h.
  const opened = useRef(false);
  const mySpeed = me?.speedKmh ?? 0;
  useEffect(() => {
    if (!autoRideMode || opened.current || mySpeed < 20) return;
    opened.current = true;
    // Na prévia no navegador não abre sozinho, para dar para ver o mapa.
    if (process.env.EXPO_OS !== 'web') router.push('/pilotagem');
  }, [autoRideMode, mySpeed]);

  if (!group.loading && !group.groupId) {
    return (
      <ThemedView style={{ flex: 1 }}>
        <SafeAreaView edges={['top']} style={styles.emptyWrap}>
          <EmptyState
            icon="account-group-outline"
            title="Monte o seu bonde"
            text="Crie um grupo e chame a galera pelo WhatsApp, ou entre com o código de um grupo que já existe. Aí todo mundo aparece aqui no mapa."
            action="Criar ou entrar em um grupo"
            onAction={() => router.push('/grupos')}
          />
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.liveRow}>
          <LiveDot />
          <ThemedText type="small" style={styles.liveText}>
            AO VIVO · {riders.length} PILOTOS
          </ThemedText>
          <View style={{ flex: 1 }} />
          <Pressable onPress={() => router.push('/grupos')} accessibilityRole="button" style={styles.chip}>
            <Icon name="account-group-outline" size={16} color={theme.text} />
            <ThemedText type="small" style={{ fontWeight: '700' }}>
              Grupos
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => router.push('/explorar/novo-role')}
            accessibilityRole="button"
            style={[styles.chip, { backgroundColor: Accent }]}>
            <Icon name="map-marker-path" size={16} color="#fff" />
            <ThemedText type="small" style={{ fontWeight: '700', color: '#fff' }}>
              Planejar
            </ThemedText>
          </Pressable>
        </View>
        <ThemedText type="subtitle" numberOfLines={2}>
          {plan.points.length ? plan.title : group.name || 'Seu grupo'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {plan.points.length
            ? `${plan.eventId ? 'Grupo do evento' : group.name} · ${plan.from} → ${plan.to} · ${formatKm(plan.distanceKm)} · ${formatDuration(plan.durationMin)}`
            : 'Nenhum rolê planejado. Toque em Planejar para escolher a rota.'}
        </ThemedText>
      </SafeAreaView>

      <View style={{ flex: 1 }}>
        <GroupMap
          riders={riders}
          positions={positions}
          route={plan.points}
          meetingPoint={plan.meetingPoint}
          focusId={focusId}
          onSelect={setFocusId}
        />
        {behind.map((p) => {
          const r = riders.find((x) => x.id === p.userId);
          if (!r) return null;
          const km = me ? distanceKm(me, p) : null;
          return (
            <Animated.View key={p.userId} entering={FadeInDown} style={styles.alertWrap}>
              <Pressable style={styles.alert} onPress={() => setFocusId(p.userId)} accessibilityRole="button">
                <Icon name="alert-circle" size={22} color="#fff" />
                <View style={{ flex: 1 }}>
                  <ThemedText style={styles.alertText}>
                    {r.name} ficou {km != null ? formatKm(km) : 'longe'} para trás
                  </ThemedText>
                  <ThemedText type="small" style={{ color: 'rgba(255,255,255,0.85)' }}>
                    Toque para ver no mapa
                  </ThemedText>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      <ThemedView type="backgroundElement" style={[styles.sheet, { paddingBottom: BottomTabInset + 12 }]}>
        <View style={[styles.handle, { backgroundColor: theme.backgroundSelected }]} />
        <View style={styles.actions}>
          <Pressable onPress={() => router.push('/role/na-rota')} style={styles.onRoute} accessibilityRole="button">
            <View
              style={[
                styles.weather,
                { backgroundColor: rainText ? 'rgba(47,125,225,0.12)' : 'rgba(24,169,87,0.12)' },
              ]}>
              <Icon
                name={rainText ? 'weather-pouring' : 'weather-sunny'}
                size={22}
                color={rainText ? Brand.info : Brand.success}
              />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <ThemedText type="smallBold" numberOfLines={2}>
                {rainText ?? 'Sem chuva prevista na rota'}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {plan.meetingPoint ? `Parada: ${plan.meetingPoint.name} · ` : ''}
                {sport.features.includes('radar')
                  ? `${radars} radares · ${stations} postos`
                  : `Categoria: ${sport.label}`}
              </ThemedText>
            </View>
          </Pressable>
          {sport.features.includes('pilotagem') && (
            <Pressable
              onPress={() => router.push('/pilotagem')}
              style={({ pressed }) => [styles.rideBtn, pressed && { transform: [{ scale: 0.97 }] }]}
              accessibilityRole="button"
              accessibilityLabel="Abrir modo pilotagem">
              <Icon name="speedometer" size={22} color="#fff" />
              <ThemedText type="smallBold" style={{ color: '#fff', fontSize: 16 }}>
                Pilotar
              </ThemedText>
            </Pressable>
          )}
        </View>
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }} showsHorizontalScrollIndicator={false}>
          {riders.map((r) => {
            const p = positions.find((x) => x.userId === r.id);
            const selected = focusId === r.id;
            const stopped = p?.speedKmh === 0;
            return (
              <Pressable
                key={r.id}
                onPress={() => setFocusId(r.id)}
                style={[styles.rider, { backgroundColor: theme.background }, selected && { borderColor: Accent }]}
                accessibilityRole="button"
                accessibilityState={{ selected }}>
                <Avatar rider={r} size={34} />
                <View>
                  <ThemedText type="smallBold">{r.id === myId ? 'Você' : r.name}</ThemedText>
                  <ThemedText
                    type="small"
                    style={{ color: stopped ? Brand.danger : theme.textSecondary, fontSize: 13 }}>
                    {p?.speedKmh != null ? (stopped ? 'parado' : `${p.speedKmh} km/h`) : 'sem sinal'}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      </ThemedView>
    </ThemedView>
  );
}

/** Bolinha pulsando de "ao vivo". */
function LiveDot() {
  const v = useSharedValue(1);
  useEffect(() => {
    v.value = withRepeat(withTiming(0.25, { duration: 900 }), -1, true);
  }, [v]);
  const style = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[styles.liveDot, style]} />;
}

const styles = StyleSheet.create({
  emptyWrap: { flex: 1, justifyContent: 'center', padding: 24 },
  header: { paddingHorizontal: 16, paddingBottom: 10, gap: 2 },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 6, paddingBottom: 4 },
  liveDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: Brand.danger },
  liveText: { fontWeight: '700', letterSpacing: 1, fontSize: 12, color: Brand.danger },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    paddingHorizontal: 12,
    minHeight: 34,
    backgroundColor: 'rgba(127,127,127,0.12)',
  },
  alertWrap: { position: 'absolute', top: 12, left: 12, right: 12 },
  alert: {
    backgroundColor: Brand.danger,
    borderRadius: 18,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    boxShadow: '0px 8px 24px rgba(229,55,43,0.35)',
  },
  alertText: { color: '#fff', fontFamily: Font.bold, fontSize: 16 },
  sheet: {
    paddingTop: 8,
    paddingHorizontal: 12,
    gap: 12,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -20,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3 },
  actions: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  onRoute: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  weather: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rideBtn: {
    backgroundColor: Brand.ink,
    borderRadius: 16,
    paddingHorizontal: 16,
    minHeight: 52,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: 'transparent',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
});
