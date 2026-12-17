import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent } from '@/constants/theme';
import { countBy, going, type RideEvent } from '@/lib/events';
import { SAMPLE_RIDERS } from '@/lib/sample-data';
import { formatDuration, formatKm } from '@/lib/stats';

export function formatEventDate(iso: string) {
  const d = new Date(iso);
  const day = d.toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
  const time = d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${day} · ${time}`;
}

export function EventCard({ event }: { event: RideEvent }) {
  const ids = going(event);
  const faces = ids.map((id) => SAMPLE_RIDERS.find((r) => r.id === id)).filter((r) => r != null);
  const maybe = countBy(event, 'talvez');
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/evento/[id]', params: { id: event.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${event.title}, ${formatEventDate(event.startsAt)}, ${ids.length} confirmados`}>
      <ThemedView type="backgroundElement" style={styles.card}>
        <RouteThumb points={event.points.map((p) => [p.latitude, p.longitude])} width={88} height={88} />
        <View style={{ flex: 1, gap: 2 }}>
          <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
            {formatEventDate(event.startsAt).toUpperCase()}
          </ThemedText>
          <ThemedText type="smallBold">{event.title}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {event.from} → {event.to} · {formatKm(event.distanceKm)} · {formatDuration(event.durationMin)}
          </ThemedText>
          <View style={styles.faces}>
            {faces.slice(0, 5).map((r, i) => (
              <View key={r.id} style={[styles.face, { marginLeft: i ? -6 : 0 }]}>
                <Avatar rider={r} size={24} />
              </View>
            ))}
            <ThemedText type="small" style={{ marginLeft: 6 }}>
              {ids.length} {ids.length === 1 ? 'vai' : 'vão'}
              {maybe ? ` · ${maybe} talvez` : ''}
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, padding: 10, flexDirection: 'row', gap: 12 },
  faces: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  face: { borderRadius: 14, borderWidth: 2, borderColor: '#fff' },
});
