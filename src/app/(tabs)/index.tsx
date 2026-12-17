import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { GroupMap } from '@/components/group-map';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, BottomTabInset } from '@/constants/theme';
import { useGroupPositions } from '@/hooks/use-group-positions';
import { SAMPLE_PLANNED, SAMPLE_RIDERS } from '@/lib/sample-data';
import { distanceKm, formatDuration, formatKm, ridersFarBehind } from '@/lib/stats';

/** Distância a partir da qual alguém conta como "ficou para trás". */
const BEHIND_LIMIT_KM = 2;

export default function GroupLiveScreen() {
  // TODO: carregar o grupo e os membros do Supabase; por enquanto, grupo de exemplo.
  const riders = SAMPLE_RIDERS;
  const positions = useGroupPositions('bonde-da-serra', riders.map((r) => r.id));
  const [focusId, setFocusId] = useState<string | null>(null);
  // TODO: rota do rolê ativo do grupo (tabela rides), calculada com planRoute().
  const plan = SAMPLE_PLANNED;

  const behind = ridersFarBehind(positions, BEHIND_LIMIT_KM);
  const me = positions.find((p) => p.userId === riders[0].id);

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <ThemedText type="subtitle">{plan.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Bonde da Serra · {riders.length} pilotos · ao vivo
        </ThemedText>
        <ThemedText type="smallBold">
          {plan.from} → {plan.to} · {plan.distanceKm} km · {formatDuration(plan.durationMin)}
        </ThemedText>
        <Link href="/grupos" style={styles.groupsLink}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Meus grupos e convites
          </ThemedText>
        </Link>
      </SafeAreaView>

      <View style={{ flex: 1 }}>
        <GroupMap riders={riders} positions={positions} route={plan.points} focusId={focusId} onSelect={setFocusId} />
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
  sheet: { paddingTop: 12, paddingHorizontal: 12 },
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
