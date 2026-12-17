import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { isDemoMode } from '@/lib/supabase';

/** Entrar com e-mail: a pessoa recebe um código de 6 dígitos, sem senha. */
export default function LoginScreen() {
  const { sendCode, verifyCode } = useAuth();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo deu errado. Tente de novo.');
    } finally {
      setBusy(false);
    }
  };

  const validEmail = /^\S+@\S+\.\S+$/.test(email.trim());

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.body}>
          <ThemedText type="title">Rolê de Moto</ThemedText>
          <ThemedText themeColor="textSecondary">
            Seu grupo no mapa durante o rolê, e o trajeto com fotos depois.
          </ThemedText>

          {step === 'email' ? (
            <>
              <Field
                value={email}
                onChangeText={setEmail}
                placeholder="seu@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                accessibilityLabel="E-mail"
              />
              <Button
                label="Receber código"
                busy={busy}
                disabled={!validEmail}
                onPress={() => run(async () => {
                  await sendCode(email);
                  setStep('code');
                })}
              />
            </>
          ) : (
            <>
              <ThemedText>
                Mandamos um código para <ThemedText type="smallBold">{email.trim()}</ThemedText>.
                {isDemoMode ? ' (Modo demonstração: digite quaisquer 6 números.)' : ''}
              </ThemedText>
              <Field
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                accessibilityLabel="Código de 6 dígitos"
                style={styles.code}
              />
              <Button
                label="Entrar"
                busy={busy}
                disabled={code.length !== 6}
                onPress={() => run(() => verifyCode(email, code))}
              />
              <Button
                label="Trocar e-mail"
                variant="secondary"
                onPress={() => {
                  setStep('email');
                  setCode('');
                  setError(null);
                }}
              />
            </>
          )}
          <ErrorText>{error}</ErrorText>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: 24, gap: 14, justifyContent: 'center' },
  code: { fontSize: 28, letterSpacing: 8, textAlign: 'center' },
});
