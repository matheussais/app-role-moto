import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sendCrashAlert } from '@/lib/emergency';
import { ME } from '@/lib/sample-data';

const SECONDS = 30;

/** Aberta quando o app detecta uma possível queda. */
export default function CrashScreen() {
  const [left, setLeft] = useState(SECONDS);
  const [sent, setSent] = useState<string | null>(null);
  const fired = useRef(false);
  const test = useLocalSearchParams<{ teste?: string }>().teste === '1';

  useEffect(() => {
    Vibration.vibrate([0, 600, 400], true);
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1_000);
    return () => {
      clearInterval(id);
      Vibration.cancel();
    };
  }, []);

  useEffect(() => {
    if (left > 0 || fired.current) return;
    fired.current = true;
    Vibration.cancel();
    // No teste não envia nada; numa queda de verdade avisa o grupo e o contato.
    // TODO: nome do perfil logado no lugar do exemplo.
    (test ? Promise.resolve(null) : sendCrashAlert(ME.name))
      .then((r) =>
        setSent(
          r == null
            ? 'Isto foi um teste: nada foi enviado. Numa queda de verdade, o grupo e seu contato seriam avisados agora.'
            : r.contact
              ? `Grupo avisado e mensagem pronta para ${r.contact.name}.`
              : 'Grupo avisado. Cadastre um contato de emergência no Perfil.',
        ),
      )
      .catch(() => setSent('Não deu para enviar o alerta. Ligue 192 (SAMU) ou 193 (Bombeiros).'));
  }, [left, test]);

  const ok = () => {
    Vibration.cancel();
    router.back();
  };

  return (
    <SafeAreaView style={styles.screen}>
      <Text style={styles.title}>{sent ? 'Alerta enviado' : 'Detectamos uma possível queda'}</Text>
      {sent ? (
        <Text style={styles.text}>{sent}</Text>
      ) : (
        <>
          <Text style={styles.text}>Se você não responder, o grupo e seu contato de emergência serão avisados em</Text>
          <Text style={styles.count} accessibilityLiveRegion="assertive">
            {left}
          </Text>
        </>
      )}
      <View style={{ flex: 1 }} />
      <Pressable onPress={ok} style={styles.okBtn} accessibilityRole="button">
        <Text style={styles.okText}>{sent ? 'Fechar' : 'Estou bem'}</Text>
      </Pressable>
      {!sent && (
        <Pressable onPress={() => setLeft(0)} style={styles.helpBtn} accessibilityRole="button">
          <Text style={styles.helpText}>Preciso de ajuda agora</Text>
        </Pressable>
      )}
      <Text style={styles.small}>Emergência: SAMU 192 · Bombeiros 193</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#e3342b', padding: 24, gap: 12 },
  title: {
    color: '#fff',
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 40,
    marginTop: 24,
  },
  text: { color: '#fff', fontSize: 18, lineHeight: 26 },
  count: {
    color: '#fff',
    fontSize: 120,
    fontWeight: '800',
    textAlign: 'center',
  },
  okBtn: {
    backgroundColor: '#fff',
    borderRadius: 20,
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
  },
  okText: { color: '#e3342b', fontSize: 30, fontWeight: '800' },
  helpBtn: {
    borderColor: '#fff',
    borderWidth: 3,
    borderRadius: 20,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  small: { color: '#fff', textAlign: 'center', opacity: 0.9 },
});
