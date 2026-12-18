import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent } from '@/constants/theme';
import { computeAchievements, SAMPLE_RIDE_HISTORY } from '@/lib/achievements';
import { isDemoMode } from '@/lib/supabase';

/** Conquistas pessoais. Sem ranking: cada um compete só consigo mesmo. */
export default function AchievementsScreen() {
  // TODO: com Supabase, montar o histórico a partir da tabela rides do usuário.
  const list = computeAchievements(isDemoMode ? SAMPLE_RIDE_HISTORY : []);
  const done = list.filter((a) => a.unlocked).length;

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.body}>
        <ThemedText type="small" themeColor="textSecondary">
          {done} de {list.length} conquistadas. Sem ranking: cada conquista é só sua.
        </ThemedText>
        <View style={styles.grid}>
          {list.map((a) => (
            <ThemedView
              key={a.id}
              type="backgroundElement"
              style={[styles.card, !a.unlocked && { opacity: 0.75 }]}
              accessibilityLabel={`${a.title}. ${a.unlocked ? 'Conquistada' : a.progressLabel}`}>
              <ThemedText style={[styles.emoji, !a.unlocked && { opacity: 0.4 }]}>{a.emoji}</ThemedText>
              <ThemedText type="smallBold">{a.title}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {a.description}
              </ThemedText>
              {a.unlocked ? (
                <ThemedText type="smallBold" style={{ color: '#16a37b' }}>
                  Conquistada
                </ThemedText>
              ) : (
                <View style={{ gap: 4 }}>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${Math.round(a.progress * 100)}%` }]} />
                  </View>
                  <ThemedText type="small">{a.progressLabel}</ThemedText>
                </View>
              )}
            </ThemedView>
          ))}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', flexGrow: 1, borderRadius: 16, padding: 12, gap: 4 },
  emoji: { fontSize: 32, lineHeight: 40 },
  track: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#9ca3af55',
    overflow: 'hidden',
  },
  fill: { height: 6, backgroundColor: Accent },
});
