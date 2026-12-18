import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon, type IconName } from '@/components/icon';
import { Logo } from '@/components/logo';
import { ThemedText } from '@/components/themed-text';
import { Button, ErrorText, Field } from '@/components/ui';
import { Brand } from '@/constants/brand';
import { Font } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { isDemoMode } from '@/lib/supabase';

/**
 * Entrar com e-mail, sem senha. A pessoa recebe um link (padrão do Supabase grátis)
 * que abre o app já logado; quando houver SMTP próprio, o e-mail também traz um código de 6 dígitos.
 */
export default function LoginScreen() {
  const { sendCode, verifyCode } = useAuth();
  const theme = useTheme();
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
    <View style={styles.screen}>
      <StatusBar style="light" />
      <RouteArt />
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView behavior="padding" style={styles.body}>
          <Animated.View entering={FadeInDown.duration(500)} style={{ gap: 18 }}>
            <Logo size={44} color="#fff" />
            <Text style={styles.hero}>Ninguém fica pra trás.</Text>
            <View style={{ gap: 10 }}>
              {FEATURES.map(([icon, text]) => (
                <View key={text} style={styles.feature}>
                  <View style={styles.featureIcon}>
                    <Icon name={icon} size={18} color={Brand.primary} />
                  </View>
                  <Text style={styles.featureText}>{text}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(150).duration(500)}
            style={[styles.sheet, { backgroundColor: theme.backgroundElement }]}>
            {step === 'email' ? (
              <>
                <ThemedText style={styles.sheetTitle}>Entrar ou criar conta</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Sem senha: mandamos um link de acesso para o seu e-mail.
                </ThemedText>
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
                  label="Receber link"
                  icon="email-fast-outline"
                  busy={busy}
                  disabled={!validEmail}
                  onPress={() =>
                    run(async () => {
                      await sendCode(email);
                      setStep('code');
                    })
                  }
                />
              </>
            ) : (
              <>
                <ThemedText style={styles.sheetTitle}>Confira seu e-mail</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  Mandamos um link para <ThemedText type="smallBold">{email.trim()}</ThemedText>. Abra o e-mail neste
                  celular e toque no link: o {Brand.name} abre já com você dentro. Se o e-mail trouxer um código, digite
                  abaixo.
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
                  icon="arrow-right"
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
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const FEATURES: [IconName, string][] = [
  ['map-marker-radius', 'A galera toda no mapa, ao vivo, durante o rolê'],
  ['calendar-star', 'Marque rolês e ache gente nova pra pilotar junto'],
  ['garage-variant', 'Sua moto em dia: óleo, revisão e valor FIPE'],
];

/** Traçado de estrada decorativo no fundo da tela de entrada. */
function RouteArt() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice">
      <Path
        d="M-20 140 C 80 120 120 220 200 210 C 290 198 300 110 410 130"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth={26}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M-20 140 C 80 120 120 220 200 210 C 290 198 300 110 410 130"
        stroke={Brand.primary}
        strokeOpacity={0.55}
        strokeWidth={4}
        strokeDasharray="14 12"
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx={200} cy={210} r={9} fill={Brand.primary} />
      <Circle cx={200} cy={210} r={22} fill={Brand.primary} fillOpacity={0.18} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.ink },
  body: { flex: 1, padding: 20, gap: 22, justifyContent: 'flex-end' },
  hero: { color: '#fff', fontFamily: Font.displayHeavy, fontSize: 52, lineHeight: 52, letterSpacing: -0.5 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255,106,19,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { color: 'rgba(255,255,255,0.86)', fontFamily: Font.semibold, fontSize: 16, flex: 1 },
  sheet: { borderRadius: 24, padding: 18, gap: 12 },
  sheetTitle: { fontFamily: Font.display, fontSize: 24, lineHeight: 28 },
  code: { fontSize: 28, letterSpacing: 8, textAlign: 'center' },
});
