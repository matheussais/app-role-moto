import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { EventCard } from '@/components/event-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui';
import { useEvents } from '@/lib/events';

/** Calendário de rolês e encontros: os eventos públicos da região e os que você foi convidado. */
export default function EventsScreen() {
  const events = useEvents();
  const [now] = useState(() => Date.now());
  const upcoming = events.filter((e) => new Date(e.startsAt).getTime() > now - 12 * 3_600_000);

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
});
