import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { formatEventDate } from '@/components/event-card';
import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent } from '@/constants/theme';
import { going, kmToStart, openEventsNearby, useEvents } from '@/lib/events';
import { SAMPLE_RIDERS } from '@/lib/sample-data';
import { formatKm } from '@/lib/stats';

/**
 * "Rolês abertos perto de você": eventos abertos de qualquer pessoa, mesmo de quem
 * você não segue, para quem está sozinho achar companhia e fazer amizade.
 */
export function OpenRidesNearby() {
  const events = openEventsNearby(useEvents());
  if (!events.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold">Rolês abertos perto de você</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Qualquer um pode pedir para ir. Bom para fazer amizade.
          </ThemedText>
        </View>
        <Pressable onPress={() => router.push('/explorar/eventos')} accessibilityRole="button" style={styles.all}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Ver todos
          </ThemedText>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {events.map((e) => {
          const host = SAMPLE_RIDERS.find((r) => r.id === e.organizerId);
          const n = going(e).length;
          return (
            <Pressable
              key={e.id}
              onPress={() => router.push({ pathname: '/evento/[id]', params: { id: e.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${e.title}, de ${e.organizerName}, ${formatEventDate(e.startsAt)}`}>
              <ThemedView type="backgroundElement" style={styles.card}>
                <RouteThumb points={e.points.map((p) => [p.latitude, p.longitude])} width={236} height={96} />
                <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
                  {formatEventDate(e.startsAt).toUpperCase()}
                </ThemedText>
                <ThemedText type="smallBold" numberOfLines={1}>
                  {e.title}
                </ThemedText>
                <View style={styles.hostRow}>
                  {host && <Avatar rider={host} size={22} />}
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
                    {e.organizerName} · {e.city} · a {formatKm(kmToStart(e))}
                  </ThemedText>
                </View>
                <ThemedText type="small">
                  {n} {n === 1 ? 'vai' : 'vão'} · {formatKm(e.distanceKm)}
                </ThemedText>
              </ThemedView>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-end', gap: 8 },
  all: { paddingVertical: 6 },
  card: { width: 256, borderRadius: 16, padding: 10, gap: 4 },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
