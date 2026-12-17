import { useEffect, useState } from 'react';
import { Platform, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { Accent } from '@/constants/theme';
import { isSharingLocation, startSharingLocation, stopSharingLocation } from '@/lib/location-task';
import { ME } from '@/lib/sample-data';

/** Perfil e garagem: moto da pessoa e o botão de pausar a localização. */
export default function ProfileScreen() {
  const [sharing, setSharing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const { email, signOut } = useAuth();

  useEffect(() => {
    if (Platform.OS !== 'web') isSharingLocation().then(setSharing).catch(() => {});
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

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={styles.body}>
        <View style={styles.row}>
          <Avatar rider={ME} size={56} />
          <View>
            <ThemedText type="subtitle">{ME.name}</ThemedText>
            <ThemedText themeColor="textSecondary">{ME.bike}</ThemedText>
          </View>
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
          {msg && <ThemedText type="small">{msg}</ThemedText>}
        </ThemedView>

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
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: 16, gap: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  card: { borderRadius: 18, padding: 14, gap: 8 },
});
