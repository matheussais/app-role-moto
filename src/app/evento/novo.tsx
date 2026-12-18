import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createEvent, parseWhen, type RideEvent } from '@/lib/events';
import { nextSaturdayAt8, useRidePlan } from '@/lib/ride-plan';
import { SAMPLE_FAMOUS_ROUTES } from '@/lib/sample-routes';
import { formatDuration, formatKm } from '@/lib/stats';

/** Cria um evento a partir de uma rota pronta ou do rolê que você acabou de planejar. */
export default function NewEventScreen() {
  const theme = useTheme();
  const { rota } = useLocalSearchParams<{ rota?: string }>();
  const plan = useRidePlan();
  const famous = SAMPLE_FAMOUS_ROUTES.find((r) => r.id === rota);
  const route = famous
    ? {
        title: famous.name,
        from: famous.from,
        to: famous.to,
        distanceKm: famous.distanceKm,
        durationMin: famous.durationMin,
        curvesPerKm: famous.curvesPerKm,
        points: famous.points.map(([latitude, longitude]) => ({
          latitude,
          longitude,
        })),
      }
    : plan;

  const start = new Date(nextSaturdayAt8());
  const pad = (n: number) => String(n).padStart(2, '0');
  const [title, setTitle] = useState(famous ? `Rolê pra ${famous.to}` : plan.title);
  const [date, setDate] = useState(`${pad(start.getDate())}/${pad(start.getMonth() + 1)}`);
  const [time, setTime] = useState('07:30');
  const [meetingPlace, setMeetingPlace] = useState('');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<RideEvent['visibility']>('convidados');
  const [requireApproval, setRequireApproval] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const startsAt = parseWhen(date, time);
    if (!title.trim()) return setError('Dê um nome para o rolê.');
    if (!startsAt) return setError('Data ou horário inválido. Use 25/12 e 07:30.');
    if (!meetingPlace.trim()) return setError('Diga onde a galera se encontra.');
    setBusy(true);
    setError(null);
    try {
      const ev = await createEvent({
        title: title.trim(),
        description: description.trim(),
        startsAt,
        meetingPlace: meetingPlace.trim(),
        from: route.from,
        to: route.to,
        distanceKm: route.distanceKm,
        durationMin: route.durationMin,
        curvesPerKm: route.curvesPerKm,
        points: route.points,
        visibility,
        requireApproval: visibility === 'publico' && requireApproval,
        city: route.from,
      });
      router.replace({
        pathname: '/evento/[id]',
        params: { id: ev.id, novo: '1' },
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para criar o evento.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        <KeyboardAwareScrollView
          bottomOffset={24}
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled">
          <ThemedView type="backgroundElement" style={styles.route}>
            <RouteThumb points={route.points.map((p) => [p.latitude, p.longitude])} width={72} height={72} />
            <View style={{ flex: 1 }}>
              <ThemedText type="small" themeColor="textSecondary">
                Rota
              </ThemedText>
              <ThemedText type="smallBold">
                {route.from} → {route.to}
              </ThemedText>
              <ThemedText type="small">
                {formatKm(route.distanceKm)} · {formatDuration(route.durationMin)}
              </ThemedText>
            </View>
          </ThemedView>
          <Pressable onPress={() => router.push('/explorar/novo-role')} accessibilityRole="button">
            <ThemedText type="smallBold" style={{ color: Accent }}>
              Trocar a rota
            </ThemedText>
          </Pressable>

          <ThemedText type="smallBold">Nome do rolê</ThemedText>
          <Field value={title} onChangeText={setTitle} placeholder="Ex.: Bate e volta pra Ubatuba" />

          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <ThemedText type="smallBold">Dia</ThemedText>
              <Field value={date} onChangeText={setDate} placeholder="25/12" keyboardType="numbers-and-punctuation" />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <ThemedText type="smallBold">Saída</ThemedText>
              <Field value={time} onChangeText={setTime} placeholder="07:30" keyboardType="numbers-and-punctuation" />
            </View>
          </View>

          <ThemedText type="smallBold">Ponto de encontro</ThemedText>
          <Field
            value={meetingPlace}
            onChangeText={setMeetingPlace}
            placeholder="Ex.: Posto Ipiranga da Dutra, km 154"
          />

          <ThemedText type="smallBold">Recado para a galera (opcional)</ThemedText>
          <Field
            value={description}
            onChangeText={setDescription}
            placeholder="Ritmo, paradas, almoço…"
            multiline
            style={{ minHeight: 80, textAlignVertical: 'top' }}
          />

          <ThemedText type="smallBold">Quem pode ver</ThemedText>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(
              [
                ['convidados', 'Só convidados', 'Quem recebe o link'],
                ['publico', 'Aberto a todos', 'Quem pilota perto vê no feed e pede para ir'],
              ] as const
            ).map(([value, label, hint]) => {
              const on = visibility === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => setVisibility(value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={[styles.option, { borderColor: on ? Accent : theme.backgroundSelected }]}>
                  <ThemedText type="smallBold">{label}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {hint}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>

          {visibility === 'publico' && (
            <ThemedView type="backgroundElement" style={styles.openBox}>
              <ThemedText type="smallBold">Rolê aberto para fazer amizade</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                Motociclistas de cidades vizinhas veem seu rolê no feed, mesmo sem te conhecer, e pedem para ir junto.
              </ThemedText>
              <View style={styles.switchRow}>
                <ThemedText style={{ flex: 1 }}>Eu aprovo quem pedir para ir</ThemedText>
                <Switch value={requireApproval} onValueChange={setRequireApproval} trackColor={{ true: Accent }} />
              </View>
            </ThemedView>
          )}

          <ErrorText>{error}</ErrorText>
          <Button label="Criar evento e convidar" onPress={submit} busy={busy} />
        </KeyboardAwareScrollView>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  openBox: { borderRadius: 14, padding: 12, gap: 6 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  route: {
    borderRadius: 16,
    padding: 10,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  option: { flex: 1, borderWidth: 1.5, borderRadius: 14, padding: 12, gap: 2 },
});
