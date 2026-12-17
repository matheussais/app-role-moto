import { StyleSheet, Text, View } from 'react-native';

import type { Rider } from '@/lib/types';

export function Avatar({ rider, size = 40 }: { rider: Rider; size?: number }) {
  return (
    <View
      style={[styles.av, { width: size, height: size, borderRadius: size / 2, backgroundColor: rider.color }]}
      accessibilityLabel={rider.name}>
      <Text style={[styles.text, { fontSize: size * 0.36 }]}>{rider.initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  av: { alignItems: 'center', justifyContent: 'center' },
  text: { color: '#fff', fontWeight: '700' },
});
