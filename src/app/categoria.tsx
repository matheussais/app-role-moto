import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui';
import { Brand } from '@/constants/brand';
import { CardShadow, Font } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { FEATURES, getSport, setSport, SPORTS, useSportChoice, type FeatureId, type SportId } from '@/lib/sport';

/**
 * Primeira tela depois do cadastro (e em Perfil > Categoria): a pessoa escolhe o que
 * vai fazer com a galera, e o app mostra só as funções que fazem sentido.
 */
export default function CategoriaScreen() {
  const theme = useTheme();
  const choice = useSportChoice();
  const editing = choice.id != null;
  const [picked, setPicked] = useState<SportId>(choice.id ?? 'moto');
  const sport = getSport(picked);
  const on = sport.features;
  const off = (Object.keys(FEATURES) as FeatureId[]).filter((f) => !on.includes(f));

  const confirm = () => {
    setSport(picked);
    if (editing && router.canGoBack()) router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.background }} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Animated.View entering={FadeInDown.duration(400)}>
          <ThemedText style={styles.kicker}>{editing ? 'CATEGORIA' : 'PASSO 1 DE 1'}</ThemedText>
          <ThemedText type="subtitle" style={styles.title}>
            O que você vai fazer com a galera?
          </ThemedText>
          <ThemedText themeColor="textSecondary">
            O {Brand.name} se ajusta ao seu jeito de rodar. Dá para trocar depois no perfil.
          </ThemedText>
        </Animated.View>

        <View style={styles.grid}>
          {SPORTS.map((s, i) => {
            const selected = s.id === picked;
            return (
              <Animated.View key={s.id} entering={FadeInDown.delay(60 * i).duration(350)} style={styles.cell}>
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setPicked(s.id)}
                  style={[
                    styles.tile,
                    { backgroundColor: selected ? Brand.ink : theme.backgroundElement },
                    selected && { borderColor: Brand.primary },
                  ]}>
                  <View
                    style={[styles.tileIcon, { backgroundColor: selected ? Brand.primary : theme.backgroundSelected }]}>
                    <Icon name={s.icon} size={28} color={selected ? '#fff' : theme.text} />
                  </View>
                  <ThemedText style={[styles.tileLabel, selected && { color: '#fff' }]}>{s.label}</ThemedText>
                  <ThemedText style={[styles.tileHint, { color: selected ? '#B9BCC3' : theme.textSecondary }]}>
                    {s.hint}
                  </ThemedText>
                  {s.id === 'moto' && (
                    <View style={styles.badge}>
                      <ThemedText style={styles.badgeText}>FEITO PARA MOTO</ThemedText>
                    </View>
                  )}
                  {selected && (
                    <View style={styles.check}>
                      <Icon name="check-bold" size={14} color="#fff" />
                    </View>
                  )}
                </Pressable>
              </Animated.View>
            );
          })}
        </View>

        <View style={[styles.summary, { backgroundColor: theme.backgroundElement }]}>
          <ThemedText style={styles.summaryTitle}>
            No seu {Brand.name} de {sport.label.toLowerCase()}
          </ThemedText>
          {on.map((f) => (
            <View key={f} style={styles.feature}>
              <Icon name={FEATURES[f].icon} size={20} color={Brand.primary} />
              <ThemedText style={styles.featureText}>{FEATURES[f].label}</ThemedText>
            </View>
          ))}
          {off.length > 0 && (
            <ThemedText themeColor="textSecondary" style={styles.offText}>
              Fica de fora:{' '}
              {off.map((f) => FEATURES[f].label.charAt(0).toLowerCase() + FEATURES[f].label.slice(1)).join(', ')}.
            </ThemedText>
          )}
        </View>

        <Button label={editing ? 'Salvar categoria' : 'Começar'} icon="arrow-right" onPress={confirm} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 20, paddingBottom: 40 },
  kicker: { color: Brand.primary, fontFamily: Font.bold, letterSpacing: 1.5, fontSize: 13 },
  title: { marginTop: 4, marginBottom: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6 },
  cell: { width: '50%', padding: 6 },
  tile: {
    borderRadius: 20,
    padding: 16,
    minHeight: 150,
    gap: 6,
    borderWidth: 2,
    borderColor: 'transparent',
    ...CardShadow,
  },
  tileIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  tileLabel: { fontFamily: Font.display, fontSize: 21, lineHeight: 24 },
  tileHint: { fontSize: 13, lineHeight: 17 },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 2,
    backgroundColor: Brand.primary,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  badgeText: { color: '#fff', fontFamily: Font.bold, fontSize: 9, letterSpacing: 0.6 },
  check: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Brand.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: { borderRadius: 20, padding: 18, gap: 10, ...CardShadow },
  summaryTitle: { fontFamily: Font.display, fontSize: 22, marginBottom: 2 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  featureText: { fontSize: 15 },
  offText: { fontSize: 13, lineHeight: 18, marginTop: 4 },
});
