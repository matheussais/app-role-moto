import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { EventCard } from '@/components/event-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { kmToStart, useEvents } from '@/lib/events';

/** Calendário de rolês e encontros: os eventos públicos da região e os que você foi convidado. */
export default function EventsScreen() {
  const theme = useTheme();
  const events = useEvents();
  const [now] = useState(() => Date.now());
  const [radius, setRadius] = useState<number | null>(null);
  const upcoming = events
    .filter((e) => new Date(e.startsAt).getTime() > now - 12 * 3_600_000)
    .filter((e) => radius == null || (e.visibility === 'publico' && kmToStart(e) <= radius));

  // Agrupa por mês para parecer um calendário.
  const byMonth = new Map<string, typeof upcoming>();
  for (const e of upcoming) {
    const m = new Date(e.startsAt).toLocaleDateString('pt-BR', {
      month: 'long',
      year: 'numeric',
    });
    byMonth.set(m, [...(byMonth.get(m) ?? []), e]);
  }

  return (
    <ThemedView style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.body}>
        <ThemedText type="small" themeColor="textSecondary">
          Escolha uma rota, marque o dia e chame a galera. Quem confirmar entra sozinho no mapa ao vivo do rolê.
        </ThemedText>
        <Button label="Criar evento de rolê" onPress={() => router.push('/evento/novo')} />
        <View style={styles.chips}>
          {[
            [null, 'Todos'],
            [25, 'Abertos até 25 km'],
            [60, 'Até 60 km'],
            [150, 'Até 150 km'],
          ].map(([value, label]) => {
            const on = radius === value;
            return (
              <Pressable
                key={String(label)}
                onPress={() => setRadius(value as number | null)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[
                  styles.chip,
                  on ? { backgroundColor: Accent, borderColor: Accent } : { borderColor: theme.backgroundSelected },
                ]}>
                <ThemedText type="small" style={on ? { color: '#fff', fontWeight: '700' } : { fontWeight: '600' }}>
                  {label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        {upcoming.length === 0 && <ThemedText>Nenhum rolê marcado ainda.</ThemedText>}
        {[...byMonth.entries()].map(([month, list]) => (
          <ThemedView key={month} style={{ gap: 8 }}>
            <ThemedText type="smallBold" style={styles.month}>
              {month}
            </ThemedText>
            {list.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </ThemedView>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12 },
  month: { marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center' },
});
