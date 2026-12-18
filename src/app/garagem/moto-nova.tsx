import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { fipeBrands, fipeModels, fipeQuote, fipeYears, filterByText, parseFipePrice, type NamedCode } from '@/lib/fipe';
import { loadGarage, saveBike } from '@/lib/garage';
import { DEFAULT_INTERVALS } from '@/lib/maintenance';

type Step = 'marca' | 'modelo' | 'ano' | 'detalhes';
const COLORS = ['#e3342b', '#3aa335', '#2f7de1', '#111111', '#f2f2f2', '#e08a12', '#8a4fd8', '#5b6470'];

/** Cadastrar a moto escolhendo marca, modelo e ano na tabela FIPE. */
export default function NewBikeScreen() {
  const [step, setStep] = useState<Step>('marca');
  const [list, setList] = useState<NamedCode[]>([]);
  const [search, setSearch] = useState('');
  const [brand, setBrand] = useState<NamedCode | null>(null);
  const [model, setModel] = useState<NamedCode | null>(null);
  const [year, setYear] = useState<NamedCode | null>(null);
  const [km, setKm] = useState('');
  const [nickname, setNickname] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load =
      step === 'marca'
        ? fipeBrands()
        : step === 'modelo' && brand
          ? fipeModels(brand.code)
          : step === 'ano' && brand && model
            ? fipeYears(brand.code, model.code)
            : null;
    if (!load) return;
    let alive = true;
    load
      .then((l) => alive && setList(l))
      .catch((e) => alive && setError(e instanceof Error ? e.message : 'Sem conexão com a FIPE.'));
    return () => {
      alive = false;
    };
  }, [step, brand, model]);

  const pick = (item: NamedCode) => {
    setSearch('');
    setList([]);
    setError(null);
    if (step === 'marca') {
      setBrand(item);
      setStep('modelo');
    } else if (step === 'modelo') {
      setModel(item);
      setStep('ano');
    } else {
      setYear(item);
      setStep('detalhes');
    }
  };

  const save = async () => {
    if (!brand || !model || !year) return;
    setBusy(true);
    setError(null);
    try {
      const q = await fipeQuote(brand.code, model.code, year.code);
      const g = await loadGarage();
      await saveBike({
        // Por enquanto uma moto por pessoa: substitui a que estiver cadastrada.
        id: g.bikes[0]?.id,
        brand: q.brand,
        model: q.model,
        year: q.modelYear,
        nickname: nickname.trim() || null,
        color,
        odometerKm: Number(km.replace(/\D/g, '')) || 0,
        fipe: {
          code: q.codeFipe,
          brandId: brand.code,
          modelId: model.code,
          yearId: year.code,
          price: parseFipePrice(q.price) ?? 0,
          reference: q.referenceMonth,
        },
        intervals: g.bikes[0]?.intervals ?? DEFAULT_INTERVALS,
      });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para salvar.');
      setBusy(false);
    }
  };

  if (step === 'detalhes') {
    return (
      <ThemedView style={styles.body}>
        <ThemedText type="subtitle">
          {model?.name} {year?.name.split(' ')[0]}
        </ThemedText>
        <ThemedText type="smallBold">Km atual</ThemedText>
        <Field value={km} onChangeText={setKm} keyboardType="number-pad" placeholder="Ex.: 41250" />
        <ThemedText type="smallBold">Apelido (opcional)</ThemedText>
        <Field value={nickname} onChangeText={setNickname} placeholder="Ex.: Verdinha" />
        <ThemedText type="smallBold">Cor no mapa</ThemedText>
        <View style={styles.colors}>
          {COLORS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setColor(c)}
              accessibilityRole="button"
              accessibilityLabel={`Cor ${c}`}
              accessibilityState={{ selected: color === c }}
              style={[styles.swatch, { backgroundColor: c }, color === c && styles.swatchOn]}
            />
          ))}
        </View>
        <Button label="Salvar moto" busy={busy} onPress={save} />
        <ErrorText>{error}</ErrorText>
      </ThemedView>
    );
  }

  const title = step === 'marca' ? 'Marca' : step === 'modelo' ? `Modelo da ${brand?.name}` : `Ano da ${model?.name}`;
  return (
    <ThemedView style={{ flex: 1 }}>
      <View style={styles.head}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <Field value={search} onChangeText={setSearch} placeholder="Buscar" autoCorrect={false} />
        <ErrorText>{error}</ErrorText>
      </View>
      <FlatList
        renderScrollComponent={(props) => <KeyboardAwareScrollView {...props} bottomOffset={24} />}
        data={filterByText(list, search)}
        keyExtractor={(i) => i.code}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable onPress={() => pick(item)} style={styles.option} accessibilityRole="button">
            <ThemedText>{item.name}</ThemedText>
          </Pressable>
        )}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: 16, gap: 10 },
  head: { padding: 16, gap: 8 },
  option: { paddingHorizontal: 16, paddingVertical: 14, minHeight: 48 },
  colors: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#0002' },
  swatchOn: { borderWidth: 4, borderColor: '#e3342b' },
});
