import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText } from '@/components/ui';
import { Accent } from '@/constants/theme';
import { useAuth } from '@/lib/auth';
import { useSportChoice } from '@/lib/sport';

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

  // Já entrou: segue para a escolha da categoria (primeiro acesso) ou para o app.
  // As telas do app são protegidas, então ir para '/' antes de escolher a categoria não faz nada.
  const sportChoice = useSportChoice();
  useEffect(() => {
    if (!signedIn || !sportChoice.loaded) return;
    router.replace(sportChoice.id ? '/' : '/categoria');
  }, [signedIn, sportChoice.loaded, sportChoice.id]);

  // Link sem código (ou que não deu em nada): não deixa a pessoa presa girando.
  useEffect(() => {
    if (signedIn) return;
    const t = setTimeout(
      () => setError((cur) => cur ?? 'Não deu para entrar com esse link. Peça outro.'),
      params.code ? 20000 : 3000,
    );
    return () => clearTimeout(t);
  }, [params.code, signedIn]);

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
