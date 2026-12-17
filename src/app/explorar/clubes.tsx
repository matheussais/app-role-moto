import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useClubs } from '@/lib/community';

/** Moto clubes da região, cada um com página própria. */
export default function ClubsScreen() {
  const clubs = useClubs();
  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.body}>
        {clubs.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => router.push({ pathname: '/clube/[id]', params: { id: c.id } })}
            accessibilityRole="button">
            <ThemedView type="backgroundElement" style={styles.card}>
              <View style={[styles.badge, { backgroundColor: c.color }]}>
                <ThemedText style={styles.badgeText}>
                  {c.name
                    .split(' ')
                    .filter((w) => w.length > 2)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')}
                </ThemedText>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <ThemedText type="smallBold">{c.name}</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {c.city} · {c.memberIds.length} membros · desde {c.founded}
                </ThemedText>
                <ThemedText type="small" numberOfLines={2}>
                  {c.description}
                </ThemedText>
              </View>
            </ThemedView>
          </Pressable>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  card: {
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  badge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#fff', fontWeight: '800', fontSize: 18 },
});
