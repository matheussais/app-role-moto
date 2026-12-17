import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { LivePosition, Rider } from '@/lib/types';

type Props = {
  riders: Rider[];
  positions: LivePosition[];
  route?: { latitude: number; longitude: number }[];
  focusId?: string | null;
  onSelect?: (riderId: string) => void;
  meetingPoint?: { latitude: number; longitude: number; name: string } | null;
};

/**
 * No navegador não há mapa nativo. Para prévia, desenha os pinos nas posições
 * relativas entre si, sobre um fundo liso. No celular aparece o mapa de verdade.
 */
export function GroupMap({ riders, positions, focusId, onSelect }: Props) {
  if (!positions.length) return <View style={styles.box} />;
  const lats = positions.map((p) => p.latitude);
  const lons = positions.map((p) => p.longitude);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const span = Math.max(maxLat - minLat, maxLon - minLon, 0.01);
  const pos = (p: LivePosition) => ({
    left: `${10 + ((p.longitude - minLon) / span) * 80}%` as const,
    top: `${10 + ((maxLat - p.latitude) / span) * 80}%` as const,
  });

  return (
    <View style={styles.box}>
      {positions.map((p) => {
        const r = riders.find((x) => x.id === p.userId);
        if (!r) return null;
        const sel = focusId === r.id;
        return (
          <Pressable
            key={p.userId}
            onPress={() => onSelect?.(r.id)}
            style={[styles.pin, pos(p), { backgroundColor: r.color }, sel && styles.sel]}
            accessibilityLabel={r.name}>
            <Text style={styles.pinText}>{r.initials}</Text>
          </Pressable>
        );
      })}
      <Text style={styles.note}>Prévia na web · no celular aparece o mapa real</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, backgroundColor: '#dfe5dc' },
  pin: {
    position: 'absolute',
    width: 34,
    height: 34,
    marginLeft: -17,
    marginTop: -17,
    borderRadius: 17,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sel: { transform: [{ scale: 1.3 }] },
  pinText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  note: {
    position: 'absolute',
    bottom: 8,
    alignSelf: 'center',
    fontSize: 12,
    color: '#62666d',
  },
});
