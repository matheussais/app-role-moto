import * as Updates from 'expo-updates';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Brand } from '@/constants/brand';
import { Font } from '@/constants/theme';

/**
 * Atualização pelo ar: ao abrir o app, procura uma versão nova (EAS Update), baixa
 * em segundo plano e mostra um aviso para reiniciar. Sem precisar baixar outro APK.
 */
export function UpdateBanner() {
  const [ready, setReady] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let alive = true;
    (async () => {
      try {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return;
        await Updates.fetchUpdateAsync();
        if (alive) setReady(true);
      } catch {
        // Sem internet ou sem atualização: segue com a versão atual.
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!ready) return null;
  return (
    <Animated.View entering={FadeInDown.duration(300)} style={[styles.wrap, { top: insets.top + 8 }]}>
      <Pressable onPress={() => Updates.reloadAsync().catch(() => {})} accessibilityRole="button" style={styles.banner}>
        <Icon name="cellphone-arrow-down" size={22} color="#fff" />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Nova versão do {Brand.name} pronta</Text>
          <Text style={styles.text}>Toque para atualizar agora</Text>
        </View>
        <Icon name="refresh" size={22} color="#fff" />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, zIndex: 100 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Brand.ink,
    borderRadius: 16,
    padding: 14,
    borderWidth: 2,
    borderColor: Brand.primary,
  },
  title: { color: '#fff', fontFamily: Font.bold, fontSize: 15 },
  text: { color: '#B9BCC3', fontFamily: Font.regular, fontSize: 13 },
});
