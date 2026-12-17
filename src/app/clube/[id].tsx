import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { EventCard } from '@/components/event-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText } from '@/components/ui';
import { requestToJoinClub, useClubs } from '@/lib/community';
import { useEvents } from '@/lib/events';
import { ME, SAMPLE_RIDERS } from '@/lib/sample-data';
import { formatKm } from '@/lib/stats';

/** Página do moto clube: quem é, membros, próximos rolês e histórico. */
export default function ClubScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const club = useClubs().find((c) => c.id === id);
  const events = useEvents();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!club) return null;

  const members = club.memberIds.map((m) => SAMPLE_RIDERS.find((r) => r.id === m)).filter((r) => r != null);
  const isMember = club.memberIds.includes(ME.id);
  // TODO: com Supabase, eventos têm club_id. No exemplo, os eventos organizados por membros.
  const upcoming = events.filter((e) => club.memberIds.includes(e.organizerId)).slice(0, 2);
  const totalKm = club.history.reduce((s, h) => s + h.km, 0);

  const join = async () => {
    try {
      const r = await requestToJoinClub(club.id);
      setStatus(r === 'pendente' ? 'Pedido enviado. Um admin do clube vai aprovar.' : 'Você entrou no clube!');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para entrar.');
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <Stack.Screen options={{ title: club.name }} />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={[styles.cover, { backgroundColor: club.color }]}>
          <ThemedText style={styles.coverTitle}>{club.name}</ThemedText>
          <ThemedText style={styles.coverSub}>
            {club.city} · desde {club.founded}
          </ThemedText>
        </View>
        <ThemedText>{club.description}</ThemedText>
        <View style={styles.stats}>
          <Stat value={String(members.length)} label="membros" />
          <Stat value={String(club.history.length)} label="rolês" />
          <Stat value={formatKm(totalKm)} label="rodados juntos" />
        </View>
        {isMember ? (
          <ThemedText type="smallBold">Você é membro deste clube.</ThemedText>
        ) : (
          club.openToJoin && <Button label="Pedir para entrar" onPress={join} />
        )}
        {status && <ThemedText type="small">{status}</ThemedText>}
        <ErrorText>{error}</ErrorText>

        <ThemedText type="smallBold">Membros</ThemedText>
        <View style={styles.people}>
          {members.map((r) => (
            <View key={r.id} style={styles.person}>
              <Avatar rider={r} size={44} />
              <ThemedText type="small" numberOfLines={1}>
                {r.name}
              </ThemedText>
            </View>
          ))}
        </View>

        {upcoming.length > 0 && <ThemedText type="smallBold">Próximos rolês</ThemedText>}
        {upcoming.map((e) => (
          <EventCard key={e.id} event={e} />
        ))}

        <ThemedText type="smallBold">Histórico de rolês</ThemedText>
        {club.history.map((h) => (
          <ThemedView key={h.date + h.title} type="backgroundElement" style={styles.hist}>
            <ThemedText type="smallBold">{h.title}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {new Date(`${h.date}T12:00:00`).toLocaleDateString('pt-BR', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}{' '}
              · {formatKm(h.km)} · {h.riders} pilotos
            </ThemedText>
          </ThemedView>
        ))}
      </ScrollView>
    </ThemedView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <ThemedView type="backgroundElement" style={styles.stat}>
      <ThemedText type="smallBold">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  cover: {
    borderRadius: 18,
    padding: 18,
    minHeight: 110,
    justifyContent: 'flex-end',
  },
  coverTitle: { color: '#fff', fontSize: 24, fontWeight: '800' },
  coverSub: { color: '#fff', opacity: 0.9 },
  stats: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, borderRadius: 14, padding: 10, alignItems: 'center' },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  person: { width: 56, alignItems: 'center', gap: 4 },
  hist: { borderRadius: 14, padding: 12, gap: 2 },
});
