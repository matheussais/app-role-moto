import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, EmptyState, SectionHeader, Tag } from '@/components/ui';
import { Brand } from '@/constants/brand';
import { BottomTabInset, Font } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fipeQuote, parseFipePrice } from '@/lib/fipe';
import { my, useSport, type FeatureId } from '@/lib/sport';
import { loadGarage, saveBike, type Bike, type Garage } from '@/lib/garage';
import {
  serviceLabel,
  describeDue,
  dueStatus,
  formatBRL,
  sortByUrgency,
  totalSpent,
  type DueStatus,
  type ServiceType,
} from '@/lib/maintenance';

const LEVEL_COLOR: Record<DueStatus['level'], string> = {
  vencido: Brand.danger,
  'em-breve': Brand.warning,
  'sem-registro': '#8b9098',
  ok: Brand.success,
};

const SERVICE_ICON: Record<ServiceType, IconName> = {
  oleo: 'oil',
  'filtro-oleo': 'filter-outline',
  relacao: 'cog',
  'pneu-dianteiro': 'tire',
  'pneu-traseiro': 'tire',
  freio: 'car-brake-alert',
  revisao: 'wrench',
  outro: 'tools',
};
const LEVEL_LABEL: Record<DueStatus['level'], string> = {
  vencido: 'Vencido',
  'em-breve': 'Em breve',
  'sem-registro': 'Sem registro',
  ok: 'Em dia',
};

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export default function GarageScreen() {
  const theme = useTheme();
  const sport = useSport();
  const has = (f: FeatureId) => sport.features.includes(f);
  const [garage, setGarage] = useState<Garage | null>(null);
  const [kmText, setKmText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fipeBusy, setFipeBusy] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);

  const reload = useCallback(() => {
    loadGarage()
      .then((g) => {
        setGarage(g);
        setLoadError(null);
      })
      .catch((e) => setLoadError(e instanceof Error ? e.message : String(e)));
  }, []);
  // Carrega ao abrir e de novo sempre que a aba volta a aparecer.
  useEffect(reload, [reload]);
  useFocusEffect(reload);

  if (!garage) {
    return (
      <ThemedView style={styles.center}>
        {loadError ? (
          <>
            <ThemedText type="smallBold">Não deu para carregar a garagem.</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" selectable>
              {loadError}
            </ThemedText>
            <Button label="Tentar de novo" onPress={reload} />
          </>
        ) : (
          <ActivityIndicator color={Brand.primary} />
        )}
      </ThemedView>
    );
  }
  const bike = garage.bikes.find((b) => (b.kind ?? 'moto') === sport.kind);

  if (!bike) {
    return (
      <ThemedView style={{ flex: 1 }}>
        <SafeAreaView edges={['top']} style={styles.body}>
          <ThemedText type="subtitle">{sport.garage}</ThemedText>
          <EmptyState
            icon={sport.icon}
            title={`${cap(my(sport))} mora aqui`}
            text={`Cadastre ${my(sport)} para acompanhar manutenções, gastos${has('fipe') ? ' e o valor na tabela FIPE' : ''}.`}
            action={`Cadastrar ${sport.art === 'a' ? 'minha' : 'meu'} ${sport.vehicle}`}
            onAction={() => router.push('/garagem/moto-nova')}
          />
        </SafeAreaView>
      </ThemedView>
    );
  }

  const records = garage.records.filter((r) => r.bikeId === bike.id);
  const statuses = sortByUrgency(bike.intervals.map((i) => dueStatus(i, records, bike.odometerKm)));
  const history = [...records].sort((a, b) => b.date.localeCompare(a.date));

  const updateKm = async () => {
    const km = Number(kmText.replace(/\D/g, ''));
    if (!km || km < bike.odometerKm) {
      setError(`Digite um km maior que ${bike.odometerKm.toLocaleString('pt-BR')}.`);
      return;
    }
    setError(null);
    await saveBike({ ...bike, odometerKm: km });
    setKmText('');
    reload();
  };

  const refreshFipe = async (b: Bike) => {
    if (!b.fipe) return router.push('/garagem/moto-nova');
    setFipeBusy(true);
    setError(null);
    try {
      const q = await fipeQuote(b.fipe.brandId, b.fipe.modelId, b.fipe.yearId);
      const price = parseFipePrice(q.price);
      if (price) await saveBike({ ...b, fipe: { ...b.fipe, price, reference: q.referenceMonth } });
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para consultar a FIPE.');
    } finally {
      setFipeBusy(false);
    }
  };

  const urgent = statuses.filter((x) => x.level === 'vencido' || x.level === 'em-breve').length;

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <KeyboardAwareScrollView
          bottomOffset={24}
          contentContainerStyle={[styles.body, { paddingBottom: BottomTabInset + 24 }]}>
          <ThemedText type="subtitle">{sport.garage}</ThemedText>

          <Animated.View entering={FadeInDown.duration(400)} style={styles.hero}>
            <View style={[styles.stripe, { backgroundColor: bike.color }]} />
            <View style={styles.heroTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroBrand}>{bike.brand.toUpperCase()}</Text>
                <Text style={styles.heroModel}>{bike.model}</Text>
                <Text style={styles.heroSub}>
                  {bike.year}
                  {bike.nickname ? ` · “${bike.nickname}”` : ''}
                </Text>
              </View>
              <View style={[styles.bikeIcon, { backgroundColor: bike.color }]}>
                <Icon name={sport.icon} size={34} color="#fff" />
              </View>
            </View>
            <View style={styles.heroStats}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroLabel}>HODÔMETRO</Text>
                <Text style={styles.heroNumber}>{bike.odometerKm.toLocaleString('pt-BR')} km</Text>
              </View>
              {has('fipe') && (
                <Pressable style={{ flex: 1 }} onPress={() => refreshFipe(bike)} accessibilityRole="button">
                  <Text style={styles.heroLabel}>TABELA FIPE</Text>
                  <Text style={styles.heroNumber}>
                    {fipeBusy ? 'Consultando…' : bike.fipe ? formatBRL(bike.fipe.price) : 'Consultar'}
                  </Text>
                  {bike.fipe && <Text style={styles.heroSub}>{bike.fipe.reference}</Text>}
                </Pressable>
              )}
            </View>
            <View style={styles.row}>
              <TextInput
                value={kmText}
                onChangeText={setKmText}
                placeholder="Atualizar km"
                placeholderTextColor="rgba(255,255,255,0.45)"
                keyboardType="number-pad"
                accessibilityLabel="Km atual"
                style={styles.kmInput}
              />
              <Pressable
                onPress={updateKm}
                disabled={!kmText}
                accessibilityRole="button"
                style={[styles.kmBtn, !kmText && { opacity: 0.5 }]}>
                <Text style={styles.kmBtnText}>Salvar</Text>
              </Pressable>
            </View>
            {error && <Text style={styles.heroError}>{error}</Text>}
          </Animated.View>

          <View style={styles.quick}>
            <QuickAction icon="chart-bar" label="Estatísticas" onPress={() => router.push('/estatisticas')} />
            <QuickAction
              icon="wrench-outline"
              label="Manutenção"
              onPress={() => router.push({ pathname: '/garagem/manutencao', params: { bikeId: bike.id } })}
            />
            {has('marketplace') && (
              <QuickAction icon="store-outline" label="Peças" onPress={() => router.push('/explorar/marketplace')} />
            )}
            {has('oficinas') && (
              <QuickAction icon="tools" label="Oficinas" onPress={() => router.push('/explorar/oficinas')} />
            )}
          </View>

          <SectionHeader
            title="Manutenção"
            hint={
              urgent
                ? `${urgent} ${urgent === 1 ? 'item pede' : 'itens pedem'} atenção · gasto total ${formatBRL(totalSpent(records))}`
                : `Tudo em dia · gasto total ${formatBRL(totalSpent(records))}`
            }
          />
          {statuses.map((st, i) => (
            <Animated.View key={st.type} entering={FadeInDown.delay(60 + i * 40).duration(350)}>
              <ThemedView type="backgroundElement" style={styles.item}>
                <View style={[styles.serviceIcon, { backgroundColor: `${LEVEL_COLOR[st.level]}1F` }]}>
                  <Icon name={SERVICE_ICON[st.type]} size={22} color={LEVEL_COLOR[st.level]} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold" style={{ fontSize: 16 }}>
                    {serviceLabel(st.type, sport.kind)}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {describeDue(st)}
                  </ThemedText>
                </View>
                <View>
                  <Tag label={LEVEL_LABEL[st.level].toUpperCase()} color={LEVEL_COLOR[st.level]} />
                </View>
              </ThemedView>
            </Animated.View>
          ))}
          <Button
            label="Registrar manutenção"
            icon="plus"
            onPress={() => router.push({ pathname: '/garagem/manutencao', params: { bikeId: bike.id } })}
          />

          <SectionHeader title="Histórico" />
          <ThemedView type="backgroundElement" style={styles.histCard}>
            {history.map((r, i) => (
              <View
                key={r.id}
                style={[
                  styles.hist,
                  i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.backgroundSelected },
                ]}>
                <Icon name={SERVICE_ICON[r.type]} size={20} color={theme.textSecondary} />
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold">{serviceLabel(r.type, sport.kind)}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {r.date.split('-').reverse().join('/')} · {r.odometerKm.toLocaleString('pt-BR')} km
                    {r.shop ? ` · ${r.shop}` : ''}
                  </ThemedText>
                </View>
                {!!r.costBRL && <ThemedText type="smallBold">{formatBRL(r.costBRL)}</ThemedText>}
              </View>
            ))}
          </ThemedView>
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function QuickAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.qa, pressed && { opacity: 0.6 }]}>
      <ThemedView type="backgroundElement" style={styles.qaIcon}>
        <Icon name={icon} size={24} color={theme.text} />
      </ThemedView>
      <ThemedText type="small" style={{ fontWeight: '600' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  body: { padding: 16, gap: 12 },
  hero: { backgroundColor: Brand.ink, borderRadius: 24, padding: 18, paddingLeft: 24, gap: 16, overflow: 'hidden' },
  stripe: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 8 },
  heroTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  heroBrand: { color: Brand.primary, fontFamily: Font.bold, fontSize: 13, letterSpacing: 1.5 },
  heroModel: { color: '#fff', fontFamily: Font.displayHeavy, fontSize: 30, lineHeight: 32 },
  heroSub: { color: 'rgba(255,255,255,0.6)', fontFamily: Font.regular, fontSize: 14 },
  bikeIcon: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  heroStats: { flexDirection: 'row', gap: 12 },
  heroLabel: { color: 'rgba(255,255,255,0.55)', fontFamily: Font.bold, fontSize: 11, letterSpacing: 1.2 },
  heroNumber: { color: '#fff', fontFamily: Font.display, fontSize: 26, lineHeight: 30 },
  heroError: { color: '#ffb4a8', fontFamily: Font.semibold, fontSize: 14 },
  kmInput: {
    flex: 1,
    minWidth: 0,
    width: 0,
    backgroundColor: Brand.inkSoft,
    color: '#fff',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: Font.regular,
  },
  kmBtn: {
    backgroundColor: Brand.primary,
    borderRadius: 14,
    paddingHorizontal: 18,
    minHeight: 46,
    justifyContent: 'center',
  },
  kmBtnText: { color: '#fff', fontFamily: Font.bold, fontSize: 16 },
  quick: { flexDirection: 'row', justifyContent: 'space-between' },
  qa: { alignItems: 'center', gap: 6, flex: 1 },
  qaIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  item: { borderRadius: 18, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  serviceIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  histCard: { borderRadius: 18, paddingHorizontal: 14 },
  hist: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
});
