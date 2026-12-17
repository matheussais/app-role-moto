import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useAuth } from '@/lib/auth';

/**
 * Aberta pelo link do e-mail de login: rotta://entrar-email?code=…
 * Troca o código do link por uma sessão e segue para o app.
 */
export default function EmailLinkScreen() {
  const params = useLocalSearchParams<{ code?: string; error_description?: string }>();
  const { finishEmailLink, signedIn } = useAuth();
  const [error, setError] = useState<string | null>(params.error_description ?? null);

  const started = useRef(false);

  useEffect(() => {
    if (!params.code || signedIn || started.current) return;
    started.current = true;
    finishEmailLink(params.code).catch((e) =>
      setError(e instanceof Error ? e.message : 'Não deu para entrar com esse link.'),
    );
  }, [params.code, signedIn, finishEmailLink]);

  useEffect(() => {
    if (signedIn) router.replace('/');
  }, [signedIn]);

  return (
    <ThemedView style={styles.body}>
      {error ? (
        <>
          <ThemedText type="subtitle">Link não funcionou</ThemedText>
          <ErrorText>{error}</ErrorText>
          <Button label="Pedir outro link" onPress={() => router.replace('/login')} />
        </>
      ) : (
        <>
          <ActivityIndicator size="large" color={Accent} />
          <ThemedText>Entrando…</ThemedText>
        </>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
});
