import { AppleMaps, GoogleMaps } from 'expo-maps';
import { Platform, StyleSheet } from 'react-native';

import type { LivePosition, Rider, RoutePoint } from '@/lib/types';

type Props = {
  riders: Rider[];
  positions: LivePosition[];
  route?: RoutePoint[];
  focusId?: string | null;
  onSelect?: (riderId: string) => void;
};

/** Mapa com um pino por moto (Apple Maps no iPhone, Google Maps no Android). */
export function GroupMap({ riders, positions, route, focusId, onSelect }: Props) {
  const byId = new Map(riders.map((r) => [r.id, r]));
  const focus = positions.find((p) => p.userId === focusId) ?? positions[0] ?? route?.[0];
  const camera = focus
    ? { coordinates: { latitude: focus.latitude, longitude: focus.longitude }, zoom: focusId ? 13 : 10 }
    : undefined;

  const markers = positions.map((p) => {
    const r = byId.get(p.userId);
    return {
      id: p.userId,
      coordinates: { latitude: p.latitude, longitude: p.longitude },
      title: r?.name ?? '',
      tintColor: r?.color,
      snippet: r?.bike,
    };
  });
  const polylines = route?.length
    ? [{ coordinates: route.map(({ latitude, longitude }) => ({ latitude, longitude })), color: '#e3342b', width: 5 }]
    : [];
  const handleClick = (m: { id?: string }) => m.id && onSelect?.(m.id);

  if (Platform.OS === 'ios') {
    return (
      <AppleMaps.View
        style={styles.map}
        cameraPosition={camera}
        markers={markers}
        polylines={polylines}
        onMarkerClick={handleClick}
      />
    );
  }
  return (
    <GoogleMaps.View
      style={styles.map}
      cameraPosition={camera}
      markers={markers}
      polylines={polylines}
      onMarkerClick={handleClick}
    />
  );
}

const styles = StyleSheet.create({ map: { flex: 1 } });
