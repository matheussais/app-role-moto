import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addRecord, emptyRecord, loadGarage } from '@/lib/garage';
import { SERVICE_LABEL, type MaintenanceRecord, type ServiceType } from '@/lib/maintenance';

type Draft = Omit<MaintenanceRecord, 'id'>;

/** Registrar uma troca de óleo, revisão, pneu etc. */
export default function NewMaintenanceScreen() {
  const theme = useTheme();
  const { bikeId } = useLocalSearchParams<{ bikeId: string }>();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadGarage().then((g) => {
      const bike = g.bikes.find((b) => b.id === bikeId) ?? g.bikes[0];
      if (bike) setDraft(emptyRecord(bike));
    });
  }, [bikeId]);

  if (!draft) return <ThemedView style={{ flex: 1 }} />;
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });

  const save = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) return setError('Data no formato AAAA-MM-DD.');
    if (!draft.odometerKm) return setError('Informe o km da moto no dia do serviço.');
    setBusy(true);
    try {
      await addRecord(draft);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para salvar.');
      setBusy(false);
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={styles.body}>
        <ThemedText type="smallBold">Serviço</ThemedText>
        <View style={styles.chips}>
          {(Object.keys(SERVICE_LABEL) as ServiceType[]).map((t) => {
            const on = draft.type === t;
            return (
              <Pressable
                key={t}
                onPress={() => set({ type: t })}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.chip, { borderColor: on ? Accent : theme.backgroundSelected }]}>
                <ThemedText type="small" style={on && { color: Accent, fontWeight: '700' }}>
                  {SERVICE_LABEL[t]}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>

        <ThemedText type="smallBold">Data</ThemedText>
        <Field
          value={draft.date}
          onChangeText={(date) => set({ date })}
          placeholder="AAAA-MM-DD"
          accessibilityLabel="Data"
        />

        <ThemedText type="smallBold">Km da moto no dia</ThemedText>
        <Field
          value={draft.odometerKm ? String(draft.odometerKm) : ''}
          onChangeText={(t) => set({ odometerKm: Number(t.replace(/\D/g, '')) || 0 })}
          keyboardType="number-pad"
          accessibilityLabel="Km"
        />

        <ThemedText type="smallBold">Quanto custou (R$)</ThemedText>
        <Field
          value={draft.costBRL != null ? String(draft.costBRL) : ''}
          onChangeText={(t) => {
            const n = Number(t.replace(',', '.').replace(/[^\d.]/g, ''));
            set({ costBRL: t.trim() && Number.isFinite(n) ? n : null });
          }}
          keyboardType="decimal-pad"
          placeholder="Opcional"
          accessibilityLabel="Custo em reais"
        />

        <ThemedText type="smallBold">Oficina</ThemedText>
        <Field value={draft.shop ?? ''} onChangeText={(t) => set({ shop: t || null })} placeholder="Opcional" />

        <ThemedText type="smallBold">Observações</ThemedText>
        <Field
          value={draft.notes ?? ''}
          onChangeText={(t) => set({ notes: t || null })}
          placeholder="Ex.: óleo 10W40 sintético"
          multiline
        />

        <Button label="Salvar" busy={busy} onPress={save} />
        <ErrorText>{error}</ErrorText>
      </KeyboardAwareScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1.5,
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 40,
    justifyContent: 'center',
  },
});
