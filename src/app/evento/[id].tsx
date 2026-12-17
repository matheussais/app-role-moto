import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { formatEventDate } from '@/components/event-card';
import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  answerEvent,
  countBy,
  isHappeningSoon,
  shareEventOnWhatsApp,
  startEventRide,
  useEvent,
  type Rsvp,
} from '@/lib/events';
import { ME, SAMPLE_RIDERS } from '@/lib/sample-data';
import { formatDuration, formatKm } from '@/lib/stats';

const ANSWERS: [Rsvp, string][] = [
  ['vou', 'Vou'],
  ['talvez', 'Talvez'],
  ['nao_vou', 'Não vou'],
];

/** Evento de rolê: rota, dia, ponto de encontro, quem vai e o botão de entrar no mapa ao vivo. */
export default function EventScreen() {
  const theme = useTheme();
  const { id, novo } = useLocalSearchParams<{ id: string; novo?: string }>();
  const event = useEvent(id);
  const [error, setError] = useState<string | null>(null);

  if (!event) {
    return (
      <ThemedView style={styles.empty}>
        <ThemedText>Esse evento não existe mais.</ThemedText>
      </ThemedView>
    );
  }

  const mine = event.rsvps[ME.id];
  const people = (status: Rsvp) =>
    Object.entries(event.rsvps)
      .filter(([, v]) => v === status)
      .map(([uid]) => SAMPLE_RIDERS.find((r) => r.id === uid))
      .filter((r) => r != null);
  const goingList = people('vou');
  const soon = isHappeningSoon(event);

  const answer = async (s: Rsvp) => {
    setError(null);
    try {
      await answerEvent(event.id, s);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para responder.');
    }
  };

  const openLive = async () => {
    await startEventRide(event);
    router.navigate('/');
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Evento de rolê' }} />
      <ScrollView contentContainerStyle={styles.body}>
        {novo === '1' && (
          <ThemedView type="backgroundElement" style={styles.notice}>
            <ThemedText type="smallBold">Evento criado! Agora chame a galera pelo WhatsApp.</ThemedText>
          </ThemedView>
        )}
        <RouteThumb points={event.points.map((p) => [p.latitude, p.longitude])} width={358} height={170} />
        <ThemedText type="small" style={{ color: Accent, fontWeight: '700' }}>
          {formatEventDate(event.startsAt).toUpperCase()}
        </ThemedText>
        <ThemedText type="subtitle">{event.title}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Organizado por {event.organizerName} · {event.visibility === 'publico' ? 'Aberto a todos' : 'Só convidados'}
        </ThemedText>

        <ThemedView type="backgroundElement" style={styles.facts}>
          <Fact label="Rota" value={`${event.from} → ${event.to}`} />
          <Fact label="Distância" value={`${formatKm(event.distanceKm)} · ${formatDuration(event.durationMin)}`} />
          <Fact label="Encontro" value={event.meetingPlace} />
        </ThemedView>
        {!!event.description && <ThemedText>{event.description}</ThemedText>}

        <ThemedText type="smallBold" style={{ marginTop: 6 }}>
          Você vai?
        </ThemedText>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {ANSWERS.map(([value, label]) => {
            const on = mine === value;
            return (
              <Pressable
                key={value}
                onPress={() => answer(value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[
                  styles.answer,
                  on ? { backgroundColor: Accent, borderColor: Accent } : { borderColor: theme.backgroundSelected },
                ]}>
                <ThemedText type="smallBold" style={on ? { color: '#fff' } : undefined}>
                  {label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
        <ErrorText>{error}</ErrorText>
        {mine === 'vou' && (
          <ThemedText type="small" themeColor="textSecondary">
            Você está no grupo ao vivo do rolê. No dia, todo mundo que confirmou aparece no mapa sobre esta rota.
          </ThemedText>
        )}

        <ThemedText type="smallBold" style={{ marginTop: 6 }}>
          {goingList.length} confirmados
          {countBy(event, 'talvez') ? ` · ${countBy(event, 'talvez')} talvez` : ''}
        </ThemedText>
        <View style={styles.people}>
          {goingList.map((r) => (
            <View key={r.id} style={styles.person}>
              <Avatar rider={r} size={44} />
              <ThemedText type="small" numberOfLines={1}>
                {r.id === ME.id ? 'Você' : r.name}
              </ThemedText>
            </View>
          ))}
        </View>

        <Button label="Convidar pelo WhatsApp" onPress={() => shareEventOnWhatsApp(event)} variant="secondary" />
        {mine === 'vou' && (
          <Button label={soon ? 'Abrir mapa ao vivo do rolê' : 'Ver o rolê no mapa'} onPress={openLive} />
        )}
      </ScrollView>
    </ThemedView>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <ThemedText type="small" themeColor="textSecondary" style={{ width: 72 }}>
        {label}
      </ThemedText>
      <ThemedText type="small" style={{ flex: 1 }}>
        {value}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  notice: {
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#16a37b',
  },
  facts: { borderRadius: 14, padding: 12, gap: 6 },
  answer: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  person: { width: 56, alignItems: 'center', gap: 4 },
});
