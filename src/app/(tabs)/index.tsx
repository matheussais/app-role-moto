import { Link, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { GroupMap } from '@/components/group-map';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, BottomTabInset } from '@/constants/theme';
import { useGroupPositions } from '@/hooks/use-group-positions';
import { useRouteInfo } from '@/hooks/use-route-info';
import { rainWarning } from '@/lib/along-route';
import { planRiders, useRidePlan } from '@/lib/ride-plan';
import { ME } from '@/lib/sample-data';
import { useSettings } from '@/lib/settings';
import { distanceKm, formatDuration, formatKm, ridersFarBehind } from '@/lib/stats';

/** Distância a partir da qual alguém conta como "ficou para trás". */
const BEHIND_LIMIT_KM = 2;

export default function GroupLiveScreen() {
  // TODO: com Supabase, carregar o rolê ativo do grupo (tabela rides) e os membros.
  const plan = useRidePlan();
  const riders = planRiders(plan);
  const positions = useGroupPositions(
    plan.groupId ?? 'bonde-da-serra',
    riders.map((r) => r.id),
  );
  const [focusId, setFocusId] = useState<string | null>(null);
  const { pois, rain } = useRouteInfo(plan);
  const rainText = rainWarning(rain);
  const radars = pois.filter((p) => p.kind === 'radar').length;
  const stations = pois.filter((p) => p.kind === 'posto').length;
  const { autoRideMode } = useSettings();

  const behind = ridersFarBehind(positions, BEHIND_LIMIT_KM);
  const me = positions.find((p) => p.userId === ME.id);

  // Modo pilotagem automático: abre uma vez quando a moto passa de 20 km/h.
  const opened = useRef(false);
  const mySpeed = me?.speedKmh ?? 0;
  useEffect(() => {
    if (!autoRideMode || opened.current || mySpeed < 20) return;
    opened.current = true;
    // Na prévia no navegador não abre sozinho, para dar para ver o mapa.
    if (process.env.EXPO_OS !== 'web') router.push('/pilotagem');
  }, [autoRideMode, mySpeed]);

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <ThemedText type="subtitle">{plan.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {plan.eventId ? 'Grupo do evento' : (plan.groupName ?? 'Bonde da Serra')} · {riders.length} pilotos · ao vivo
        </ThemedText>
        <ThemedText type="smallBold">
          {plan.from} → {plan.to} · {formatKm(plan.distanceKm)} · {formatDuration(plan.durationMin)}
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <Link href="/grupos" style={styles.groupsLink}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Meus grupos
            </ThemedText>
          </Link>
          <Link href="/explorar/novo-role" style={styles.groupsLink}>
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Planejar rolê
            </ThemedText>
          </Link>
        </View>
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
            <Pressable
              key={p.userId}
              style={styles.alert}
              onPress={() => setFocusId(p.userId)}
              accessibilityRole="button">
              <ThemedText style={styles.alertText}>
                {r.name} ficou {km != null ? formatKm(km) : 'longe'} para trás. Toque para ver no mapa.
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <ThemedView type="backgroundElement" style={[styles.sheet, { paddingBottom: BottomTabInset + 12 }]}>
        <View style={styles.actions}>
          <Pressable onPress={() => router.push('/role/na-rota')} style={styles.onRoute} accessibilityRole="button">
            <ThemedText type="smallBold" numberOfLines={2}>
              {rainText ?? 'Sem chuva prevista na rota'}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {plan.meetingPoint ? `Parada: ${plan.meetingPoint.name} · ` : ''}
              {radars} radares · {stations} postos · ver no caminho
            </ThemedText>
          </Pressable>
          <Pressable
            onPress={() => router.push('/pilotagem')}
            style={styles.rideBtn}
            accessibilityRole="button"
            accessibilityLabel="Abrir modo pilotagem">
            <ThemedText type="smallBold" style={{ color: '#fff' }}>
              Pilotar
            </ThemedText>
          </Pressable>
        </View>
        <ScrollView horizontal contentContainerStyle={{ gap: 8 }} showsHorizontalScrollIndicator={false}>
          {riders.map((r) => {
            const p = positions.find((x) => x.userId === r.id);
            const selected = focusId === r.id;
            return (
              <Pressable
                key={r.id}
                onPress={() => setFocusId(r.id)}
                style={[styles.rider, selected && { borderColor: Accent }]}
                accessibilityRole="button"
                accessibilityState={{ selected }}>
                <Avatar rider={r} size={28} />
                <View>
                  <ThemedText type="smallBold">{r.name}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {p?.speedKmh != null ? `${p.speedKmh} km/h` : 'sem sinal'}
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

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingBottom: 8 },
  groupsLink: { paddingVertical: 8 },
  alert: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    backgroundColor: Accent,
    borderRadius: 14,
    padding: 12,
  },
  alertText: { color: '#fff', fontWeight: '600' },
  sheet: { paddingTop: 12, paddingHorizontal: 12, gap: 10 },
  actions: { flexDirection: 'row', gap: 8, alignItems: 'stretch' },
  onRoute: { flex: 1, minWidth: 0, justifyContent: 'center' },
  rideBtn: {
    backgroundColor: '#111',
    borderRadius: 14,
    paddingHorizontal: 18,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});
