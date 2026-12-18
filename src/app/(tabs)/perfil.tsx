import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field, MenuRow, SectionHeader } from '@/components/ui';
import { Brand } from '@/constants/brand';
import { Accent, BottomTabInset, Font } from '@/constants/theme';
import { computeAchievements, SAMPLE_RIDE_HISTORY } from '@/lib/achievements';
import { isDemoMode } from '@/lib/supabase';

import { useAuth } from '@/lib/auth';
import { getEmergencyContact, setEmergencyContact } from '@/lib/emergency';
import { isSharingLocation, startSharingLocation, stopSharingLocation } from '@/lib/location-task';
import { ME } from '@/lib/sample-data';
import { setSetting, useSettings } from '@/lib/settings';
import { ofThe, useSport, type FeatureId } from '@/lib/sport';

// TODO: com Supabase, montar o histórico a partir da tabela rides.
const HISTORY = isDemoMode ? SAMPLE_RIDE_HISTORY : [];

/** Perfil: localização, segurança, atalhos e conta. */
export default function ProfileScreen() {
  const sport = useSport();
  const has = (f: FeatureId) => sport.features.includes(f);
  const [sharing, setSharing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [saved, setSaved] = useState(false);
  const { email, signOut } = useAuth();
  // TODO: ler nome, foto e moto do perfil no Supabase.
  const meName = (email ?? 'Piloto').split('@')[0];
  const me = isDemoMode
    ? ME
    : { ...ME, name: meName.charAt(0).toUpperCase() + meName.slice(1), initials: meName.slice(0, 2).toUpperCase() };
  const settings = useSettings();

  useEffect(() => {
    if (Platform.OS !== 'web')
      isSharingLocation()
        .then(setSharing)
        .catch(() => {});
    getEmergencyContact().then((c) => {
      if (!c) return;
      setContactName(c.name);
      setContactPhone(c.phone);
      setSaved(true);
    });
  }, []);

  const toggle = async (on: boolean) => {
    if (Platform.OS === 'web') return setMsg('A localização funciona só no celular.');
    if (on) {
      const ok = await startSharingLocation();
      setSharing(ok);
      setMsg(ok ? null : 'Permita a localização "Sempre" nos ajustes do celular.');
    } else {
      await stopSharingLocation();
      setSharing(false);
    }
  };

  const saveContact = async () => {
    if (contactPhone.replace(/\D/g, '').length < 10) return setMsg('Digite o telefone com DDD.');
    setMsg(null);
    await setEmergencyContact({
      name: contactName.trim() || 'Contato',
      phone: contactPhone,
    });
    setSaved(true);
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <KeyboardAwareScrollView
          bottomOffset={24}
          contentContainerStyle={[styles.body, { paddingBottom: BottomTabInset + 24 }]}>
          <View style={styles.hero}>
            <View style={styles.heroRow}>
              <View style={styles.avatarRing}>
                <Avatar rider={me} size={68} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroName}>{me.name}</Text>
                <Text style={styles.heroSub}>{isDemoMode ? `${ME.bike} · São José dos Campos` : (email ?? '')}</Text>
              </View>
            </View>
            <View style={styles.heroStats}>
              {(
                [
                  [String(HISTORY.length), 'rolês'],
                  [HISTORY.reduce((s, r) => s + r.distanceKm, 0).toLocaleString('pt-BR'), 'km rodados'],
                  [String(computeAchievements(HISTORY).filter((a) => a.unlocked).length), 'conquistas'],
                ] as const
              ).map(([v, l]) => (
                <View key={l} style={{ flex: 1 }}>
                  <Text style={styles.heroNumber}>{v}</Text>
                  <Text style={styles.heroLabel}>{l}</Text>
                </View>
              ))}
            </View>
          </View>

          <ThemedView type="backgroundElement" style={styles.menu}>
            <MenuRow
              icon={sport.icon}
              label={`Categoria: ${sport.label}`}
              hint="Muda as funções que aparecem no app"
              onPress={() => router.push('/trocar-categoria')}
            />
            <MenuRow
              icon="trophy-outline"
              label="Conquistas"
              hint="Seus marcos, sem ranking"
              onPress={() => router.push('/conquistas')}
            />
            <MenuRow
              icon="chart-bar"
              label={`Estatísticas ${ofThe(sport)}`}
              hint="Km por mês, consumo e gastos"
              onPress={() => router.push('/estatisticas')}
            />
            <MenuRow
              icon="account-group-outline"
              label="Meus grupos"
              hint="Criar grupo e convidar a galera"
              onPress={() => router.push('/grupos')}
            />
            <MenuRow
              icon="shield-account-outline"
              label={sport.clubs}
              onPress={() => router.push('/explorar/clubes')}
            />
          </ThemedView>

          <SectionHeader title="Privacidade e pilotagem" />

          <ThemedView type="backgroundElement" style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">Compartilhar minha localização</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Só os membros dos seus grupos veem. Nunca aparece no feed.
                </ThemedText>
              </View>
              <Switch value={sharing} onValueChange={toggle} trackColor={{ true: Accent }} />
            </View>
            {has('pilotagem') && (
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold">Modo pilotagem automático</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Tela escura e botões grandes quando {sport.art} {sport.vehicle} passa de 20 km/h.
                  </ThemedText>
                </View>
                <Switch
                  value={settings.autoRideMode}
                  onValueChange={(v) => setSetting('autoRideMode', v)}
                  trackColor={{ true: Accent }}
                />
              </View>
            )}
          </ThemedView>

          <SectionHeader title="Segurança" />
          <ThemedView type="backgroundElement" style={styles.card}>
            {has('queda') && (
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <ThemedText type="smallBold">Detecção de queda</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    Se o celular sentir um impacto em movimento e você não responder em 30 s, o grupo e seu contato de
                    emergência são avisados com a sua localização.
                  </ThemedText>
                </View>
                <Switch
                  value={settings.crashDetection}
                  onValueChange={(v) => setSetting('crashDetection', v)}
                  trackColor={{ true: Accent }}
                />
              </View>
            )}
            <ThemedText type="smallBold">Contato de emergência</ThemedText>
            <Field
              value={contactName}
              onChangeText={(t) => {
                setContactName(t);
                setSaved(false);
              }}
              placeholder="Nome (ex.: Mãe)"
            />
            <Field
              value={contactPhone}
              onChangeText={(t) => {
                setContactPhone(t);
                setSaved(false);
              }}
              placeholder="Telefone com DDD"
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
            />
            <Button
              label={saved ? 'Contato salvo' : 'Salvar contato'}
              variant="secondary"
              disabled={saved}
              onPress={saveContact}
            />
            <Link href={{ pathname: '/queda', params: { teste: '1' } }} style={styles.link}>
              <ThemedText type="small" style={{ color: Accent }}>
                Ver como é o alerta de queda (teste)
              </ThemedText>
            </Link>
          </ThemedView>
          <ErrorText>{msg}</ErrorText>

          <ThemedText type="small" themeColor="textSecondary">
            Conectado como {email}
          </ThemedText>
          <Button
            label="Sair"
            variant="secondary"
            onPress={async () => {
              await stopSharingLocation();
              await signOut();
            }}
          />
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  hero: { backgroundColor: Brand.ink, borderRadius: 24, padding: 18, gap: 18 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarRing: { borderRadius: 40, borderWidth: 3, borderColor: Brand.primary, padding: 3 },
  heroName: { color: '#fff', fontFamily: Font.displayHeavy, fontSize: 32, lineHeight: 34 },
  heroSub: { color: 'rgba(255,255,255,0.65)', fontFamily: Font.regular, fontSize: 14 },
  heroStats: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 14 },
  heroNumber: { color: '#fff', fontFamily: Font.display, fontSize: 26, lineHeight: 28 },
  heroLabel: { color: 'rgba(255,255,255,0.55)', fontFamily: Font.semibold, fontSize: 12 },
  menu: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: { borderRadius: 18, padding: 14, gap: 10 },
  links: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  link: { paddingVertical: 8 },
});
