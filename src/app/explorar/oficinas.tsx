import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { callOnWhatsApp, rating, reviewWorkshop, suggestWorkshop, useWorkshops, type Workshop } from '@/lib/community';

const stars = (n: number) => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));

/** Oficinas indicadas e avaliadas pela galera do app. */
export default function WorkshopsScreen() {
  const list = useWorkshops();
  const [open, setOpen] = useState<string | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const sorted = [...list].sort((a, b) => (rating(b) ?? 0) - (rating(a) ?? 0));

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled">
        <ThemedText type="small" themeColor="textSecondary">
          Indicações de quem roda com você. A nota é a média das avaliações da comunidade.
        </ThemedText>
        {sorted.map((w) => (
          <WorkshopCard
            key={w.id}
            w={w}
            expanded={open === w.id}
            onToggle={() => setOpen(open === w.id ? null : w.id)}
          />
        ))}
        {suggesting ? (
          <SuggestForm onDone={() => setSuggesting(false)} />
        ) : (
          <Button label="Indicar uma oficina" variant="secondary" onPress={() => setSuggesting(true)} />
        )}
      </KeyboardAwareScrollView>
    </ThemedView>
  );
}

function WorkshopCard({ w, expanded, onToggle }: { w: Workshop; expanded: boolean; onToggle: () => void }) {
  const r = rating(w);
  const [myStars, setMyStars] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    if (!myStars) return setError('Escolha de 1 a 5 estrelas.');
    try {
      await reviewWorkshop(w.id, myStars, text.trim());
      setMyStars(0);
      setText('');
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para avaliar.');
    }
  };

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded }} style={{ gap: 2 }}>
        <View style={styles.row}>
          <ThemedText type="smallBold" style={{ flex: 1 }}>
            {w.name}
          </ThemedText>
          <ThemedText type="smallBold" style={{ color: '#d97706' }}>
            {r != null ? `${r.toLocaleString('pt-BR')} ${stars(r)}` : 'Sem nota'}
          </ThemedText>
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          {w.city} · {w.reviews.length} {w.reviews.length === 1 ? 'avaliação' : 'avaliações'}
        </ThemedText>
        <View style={styles.tags}>
          {w.specialties.map((s) => (
            <ThemedView key={s} style={styles.tag}>
              <ThemedText type="small">{s}</ThemedText>
            </ThemedView>
          ))}
        </View>
      </Pressable>
      {expanded && (
        <View style={{ gap: 8, marginTop: 6 }}>
          <ThemedText type="small">{w.address}</ThemedText>
          <Button
            label="Chamar no WhatsApp"
            onPress={() => callOnWhatsApp(w.phone, `Oi! Vi a ${w.name} indicada no app de rolê. `)}
          />
          {w.reviews.map((rv) => (
            <View key={rv.id} style={{ gap: 2 }}>
              <ThemedText type="smallBold">
                {rv.author}{' '}
                <ThemedText type="small" style={{ color: '#d97706' }}>
                  {stars(rv.stars)}
                </ThemedText>
              </ThemedText>
              {!!rv.text && <ThemedText type="small">{rv.text}</ThemedText>}
            </View>
          ))}
          <ThemedText type="smallBold" style={{ marginTop: 6 }}>
            Sua avaliação
          </ThemedText>
          <View style={styles.row}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => setMyStars(n)}
                accessibilityRole="button"
                accessibilityLabel={`${n} estrelas`}
                style={styles.star}>
                <ThemedText
                  style={{
                    fontSize: 28,
                    color: n <= myStars ? '#d97706' : '#9ca3af',
                  }}>
                  ★
                </ThemedText>
              </Pressable>
            ))}
          </View>
          <Field value={text} onChangeText={setText} placeholder="Como foi o serviço?" />
          <ErrorText>{error}</ErrorText>
          <Button label="Enviar avaliação" onPress={send} variant="secondary" />
        </View>
      )}
    </ThemedView>
  );
}

function SuggestForm({ onDone }: { onDone: () => void }) {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [specialties, setSpecialties] = useState('');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    if (!name.trim() || !city.trim()) return setError('Diga pelo menos o nome e a cidade.');
    try {
      await suggestWorkshop({
        name: name.trim(),
        city: city.trim(),
        address: address.trim(),
        phone: phone.trim(),
        specialties: specialties
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para salvar.');
    }
  };
  return (
    <ThemedView type="backgroundElement" style={[styles.card, { gap: 8 }]}>
      <ThemedText type="smallBold">Indicar oficina</ThemedText>
      <Field value={name} onChangeText={setName} placeholder="Nome da oficina" />
      <Field value={city} onChangeText={setCity} placeholder="Cidade" />
      <Field value={address} onChangeText={setAddress} placeholder="Endereço" />
      <Field value={phone} onChangeText={setPhone} placeholder="WhatsApp com DDD" keyboardType="phone-pad" />
      <Field value={specialties} onChangeText={setSpecialties} placeholder="Especialidades, separadas por vírgula" />
      <ErrorText>{error}</ErrorText>
      <Button label="Salvar indicação" onPress={save} />
      <Pressable onPress={onDone} accessibilityRole="button" style={{ alignItems: 'center', padding: 8 }}>
        <ThemedText type="smallBold" style={{ color: Accent }}>
          Cancelar
        </ThemedText>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  card: { borderRadius: 16, padding: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tag: { borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  star: {
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
