import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { joinGroupByCode, normalizeCode, savePendingInvite } from '@/lib/groups';

/** Aberta pelo link do convite: rolemoto://entrar/ABC123 */
export default function JoinScreen() {
  const { codigo = '' } = useLocalSearchParams<{ codigo: string }>();
  const code = normalizeCode(codigo);
  const { signedIn } = useAuth();
  const [busy, setBusy] = useState(false);
  const [joined, setJoined] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      const g = await joinGroupByCode(code);
      setJoined(g.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para entrar no grupo.');
    } finally {
      setBusy(false);
    }
  };

  if (joined) {
    return (
      <ThemedView style={styles.body}>
        <ThemedText type="subtitle">Você entrou no {joined}!</ThemedText>
        <ThemedText themeColor="textSecondary">A galera do grupo já aparece no mapa.</ThemedText>
        <Button label="Ver o mapa" onPress={() => router.replace('/')} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.body}>
      <ThemedText type="subtitle">Convite para um grupo</ThemedText>
      <ThemedText themeColor="textSecondary">Código {code}</ThemedText>
      {signedIn ? (
        <>
          <ThemedText>Ao entrar, o grupo passa a ver sua localização, e você a de todos.</ThemedText>
          <Button label="Entrar no grupo" busy={busy} onPress={join} />
        </>
      ) : (
        <>
          <ThemedText>Entre com seu e-mail primeiro. Depois voltamos para este convite.</ThemedText>
          <Button
            label="Entrar com e-mail"
            onPress={async () => {
              await savePendingInvite(code);
              router.replace('/login');
            }}
          />
        </>
      )}
      <ErrorText>{error}</ErrorText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({ body: { flex: 1, padding: 20, gap: 12 } });
