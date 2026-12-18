import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  CATEGORY_LABEL,
  callOnWhatsApp,
  createListing,
  useListings,
  type Listing,
  type ListingCategory,
} from '@/lib/community';
import { formatBRL } from '@/lib/maintenance';

const CATS = Object.keys(CATEGORY_LABEL) as ListingCategory[];

/** Marketplace: anúncios de peças e equipamentos. A conversa e o pagamento são direto com o vendedor. */
export default function MarketplaceScreen() {
  const theme = useTheme();
  const list = useListings();
  const [cat, setCat] = useState<ListingCategory | null>(null);
  const [selling, setSelling] = useState(false);
  const shown = cat ? list.filter((l) => l.category === cat) : list;

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[null, ...CATS].map((c) => {
            const on = cat === c;
            return (
              <Pressable
                key={c ?? 'todos'}
                onPress={() => setCat(c)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[
                  styles.chip,
                  on ? { backgroundColor: Accent, borderColor: Accent } : { borderColor: theme.backgroundSelected },
                ]}>
                <ThemedText type="smallBold" style={on ? { color: '#fff' } : undefined}>
                  {c ? CATEGORY_LABEL[c] : 'Tudo'}
                </ThemedText>
              </Pressable>
            );
          })}
        </ScrollView>
        {selling ? (
          <SellForm onDone={() => setSelling(false)} />
        ) : (
          <Button label="Anunciar uma peça ou equipamento" onPress={() => setSelling(true)} />
        )}
        <View style={styles.grid}>
          {shown.map((l) => (
            <ListingCard key={l.id} l={l} />
          ))}
        </View>
        <ThemedText type="small" themeColor="textSecondary">
          O app não intermedia pagamento. Combine com o vendedor e prefira encontrar em lugar público.
        </ThemedText>
      </KeyboardAwareScrollView>
    </ThemedView>
  );
}

function ListingCard({ l }: { l: Listing }) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={[styles.photo, { backgroundColor: l.color }]}>
        <ThemedText style={styles.photoText}>{CATEGORY_LABEL[l.category]}</ThemedText>
      </View>
      <View style={{ padding: 10, gap: 2, flex: 1 }}>
        <ThemedText type="smallBold">{formatBRL(l.priceBRL)}</ThemedText>
        <ThemedText type="small" numberOfLines={2}>
          {l.title}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
          {l.condition === 'novo' ? 'Novo' : 'Usado'} · {l.city}
        </ThemedText>
        {l.fits && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            Serve: {l.fits}
          </ThemedText>
        )}
        <Pressable
          onPress={() =>
            callOnWhatsApp(l.sellerPhone, `Oi ${l.sellerName}! Vi seu anúncio "${l.title}" no app de rolê. Ainda tem?`)
          }
          accessibilityRole="button"
          style={{ paddingVertical: 8, marginTop: 'auto' }}>
          <ThemedText type="smallBold" style={{ color: Accent }}>
            Falar com {l.sellerName}
          </ThemedText>
        </Pressable>
      </View>
    </ThemedView>
  );
}

function Pick<T extends string>({
  value,
  options,
  onPick,
}: {
  value: T;
  options: [T, string][];
  onPick: (v: T) => void;
}) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      {options.map(([v, label]) => (
        <Pressable
          key={v}
          onPress={() => onPick(v)}
          accessibilityRole="radio"
          accessibilityState={{ selected: v === value }}
          style={[styles.chip, { borderColor: v === value ? Accent : theme.backgroundSelected }]}>
          <ThemedText type="small">{label}</ThemedText>
        </Pressable>
      ))}
    </View>
  );
}

function SellForm({ onDone }: { onDone: () => void }) {
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState<ListingCategory>('pecas');
  const [condition, setCondition] = useState<'novo' | 'usado'>('usado');
  const [city, setCity] = useState('São José dos Campos');
  const [phone, setPhone] = useState('');
  const [fits, setFits] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    const value = Number(price.replace(/\./g, '').replace(',', '.'));
    if (!title.trim()) return setError('Diga o que está vendendo.');
    if (!value || value <= 0) return setError('Coloque o preço.');
    if (phone.replace(/\D/g, '').length < 10) return setError('Coloque seu WhatsApp com DDD.');
    try {
      await createListing({
        title: title.trim(),
        category,
        priceBRL: value,
        condition,
        city: city.trim(),
        sellerPhone: `55${phone.replace(/\D/g, '').replace(/^55/, '')}`,
        description: description.trim(),
        fits: fits.trim() || undefined,
      });
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para anunciar.');
    }
  };

  return (
    <ThemedView type="backgroundElement" style={[styles.form]}>
      <ThemedText type="smallBold">Novo anúncio</ThemedText>
      <Field value={title} onChangeText={setTitle} placeholder="Ex.: Escapamento ZX-6R" />
      <Field value={price} onChangeText={setPrice} placeholder="Preço (R$)" keyboardType="decimal-pad" />
      <Pick value={category} options={CATS.map((c) => [c, CATEGORY_LABEL[c]])} onPick={setCategory} />
      <Pick
        value={condition}
        options={[
          ['usado', 'Usado'],
          ['novo', 'Novo'],
        ]}
        onPick={setCondition}
      />
      <Field value={fits} onChangeText={setFits} placeholder="Serve em qual moto? (opcional)" />
      <Field value={city} onChangeText={setCity} placeholder="Cidade" />
      <Field value={phone} onChangeText={setPhone} placeholder="Seu WhatsApp com DDD" keyboardType="phone-pad" />
      <Field value={description} onChangeText={setDescription} placeholder="Detalhes" multiline />
      <ErrorText>{error}</ErrorText>
      <Button label="Publicar anúncio" onPress={save} />
      <Button label="Cancelar" variant="secondary" onPress={onDone} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 12 },
  chip: {
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { width: '48%', flexGrow: 1, borderRadius: 14, overflow: 'hidden' },
  photo: { height: 96, alignItems: 'center', justifyContent: 'center' },
  photoText: { color: '#fff', fontWeight: '700', opacity: 0.85 },
  form: { borderRadius: 16, padding: 12, gap: 8 },
});
