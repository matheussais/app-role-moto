import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { Accent, BottomTabInset } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { getEmergencyContact, setEmergencyContact } from '@/lib/emergency';
import { isSharingLocation, startSharingLocation, stopSharingLocation } from '@/lib/location-task';
import { ME } from '@/lib/sample-data';
import { setSetting, useSettings } from '@/lib/settings';

/** Perfil: localização, segurança, atalhos e conta. */
export default function ProfileScreen() {
  const [sharing, setSharing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [saved, setSaved] = useState(false);
  const { email, signOut } = useAuth();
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
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: BottomTabInset + 24 }]}>
          <View style={styles.row}>
            <Avatar rider={ME} size={56} />
            <View>
              <ThemedText type="subtitle">{ME.name}</ThemedText>
              <ThemedText themeColor="textSecondary">{ME.bike}</ThemedText>
            </View>
          </View>

          <View style={styles.links}>
            <Link href="/conquistas" style={styles.link}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Conquistas
              </ThemedText>
            </Link>
            <Link href="/estatisticas" style={styles.link}>
              <ThemedText type="smallBold" style={{ color: Accent }}>
                Estatísticas da moto
              </ThemedText>
            </Link>
          </View>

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
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">Modo pilotagem automático</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Tela escura e botões grandes quando a moto passa de 20 km/h.
                </ThemedText>
              </View>
              <Switch
                value={settings.autoRideMode}
                onValueChange={(v) => setSetting('autoRideMode', v)}
                trackColor={{ true: Accent }}
              />
            </View>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <ThemedText type="smallBold">Detecção de queda</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Se o celular sentir um impacto com a moto andando e você não responder em 30 s, o grupo e seu contato
                  de emergência são avisados com a sua localização.
                </ThemedText>
              </View>
              <Switch
                value={settings.crashDetection}
                onValueChange={(v) => setSetting('crashDetection', v)}
                trackColor={{ true: Accent }}
              />
            </View>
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
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: { borderRadius: 18, padding: 14, gap: 10 },
  links: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  link: { paddingVertical: 8 },
});
