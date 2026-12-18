import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { Brand } from '@/constants/brand';
import { Font } from '@/constants/theme';
import type { LivePosition, Rider } from '@/lib/types';

type LatLng = { latitude: number; longitude: number };
type Props = {
  riders: Rider[];
  positions: LivePosition[];
  route?: LatLng[];
  focusId?: string | null;
  onSelect?: (riderId: string) => void;
  meetingPoint?: { latitude: number; longitude: number; name: string } | null;
};

/**
 * Mapa desenhado (sem mapa nativo): rota e pilotos na mesma escala, sobre um fundo
 * estilizado. Usado no navegador e no Android enquanto não houver chave do Google Maps.
 */
export function SketchMap({ riders, positions, route = [], focusId, onSelect, meetingPoint }: Props) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const all: LatLng[] = [...route, ...positions];
  if (!all.length) return <View style={styles.box} />;
  const lats = all.map((p) => p.latitude);
  const lons = all.map((p) => p.longitude);
  const [minLat, maxLat, minLon, maxLon] = [Math.min(...lats), Math.max(...lats), Math.min(...lons), Math.max(...lons)];
  const kx = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
  const spanX = Math.max((maxLon - minLon) * kx, 1e-4);
  const spanY = Math.max(maxLat - minLat, 1e-4);
  const pad = 46;
  const scale = size.w ? Math.min((size.w - pad * 2) / spanX, (size.h - pad * 2) / spanY) : 0;
  const ox = (size.w - spanX * scale) / 2;
  const oy = (size.h - spanY * scale) / 2;
  const xy = (p: LatLng) => ({ x: ox + (p.longitude - minLon) * kx * scale, y: oy + (maxLat - p.latitude) * scale });
  const pts = route.map((p) => {
    const { x, y } = xy(p);
    return `${x},${y}`;
  });

  return (
    <View
      style={styles.box}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {scale > 0 && (
        <Svg width={size.w} height={size.h} style={StyleSheet.absoluteFill}>
          {Array.from({ length: 14 }, (_, i) => (
            <Line
              key={`v${i}`}
              x1={i * 44}
              y1={0}
              x2={i * 44 - 120}
              y2={size.h}
              stroke="#fff"
              strokeOpacity={0.5}
              strokeWidth={1}
            />
          ))}
          {Array.from({ length: 20 }, (_, i) => (
            <Line
              key={`h${i}`}
              x1={0}
              y1={i * 52}
              x2={size.w}
              y2={i * 52 + 40}
              stroke="#fff"
              strokeOpacity={0.5}
              strokeWidth={1}
            />
          ))}
          {pts.length > 1 && (
            <>
              <Polyline
                points={pts.join(' ')}
                fill="none"
                stroke="#fff"
                strokeWidth={11}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Polyline
                points={pts.join(' ')}
                fill="none"
                stroke={Brand.primary}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Circle {...pt(xy(route[0]))} r={7} fill={Brand.ink} stroke="#fff" strokeWidth={3} />
              <Circle {...pt(xy(route[route.length - 1]))} r={7} fill={Brand.primary} stroke="#fff" strokeWidth={3} />
            </>
          )}
          {meetingPoint && <Circle {...pt(xy(meetingPoint))} r={9} fill={Brand.ink} stroke="#fff" strokeWidth={3} />}
        </Svg>
      )}
      {scale > 0 &&
        positions.map((p) => {
          const r = riders.find((x) => x.id === p.userId);
          if (!r) return null;
          const sel = focusId === r.id;
          const { x, y } = xy(p);
          return (
            <Pressable
              key={p.userId}
              onPress={() => onSelect?.(r.id)}
              style={[styles.pin, { left: x, top: y, backgroundColor: r.color }, sel && styles.sel]}
              accessibilityLabel={r.name}>
              <Text style={styles.pinText}>{r.initials}</Text>
            </Pressable>
          );
        })}
      <Text style={styles.note}>Prévia na web · no celular aparece o mapa real</Text>
    </View>
  );
}

const pt = ({ x, y }: { x: number; y: number }) => ({ cx: x, cy: y });

const styles = StyleSheet.create({
  box: { flex: 1, backgroundColor: '#E6E4DB', overflow: 'hidden' },
  pin: {
    position: 'absolute',
    width: 36,
    height: 36,
    marginLeft: -18,
    marginTop: -18,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 3px 8px rgba(0,0,0,0.3)',
  },
  sel: { transform: [{ scale: 1.3 }], zIndex: 2 },
  pinText: { color: '#fff', fontFamily: Font.bold, fontSize: 12 },
  note: {
    position: 'absolute',
    bottom: 28,
    alignSelf: 'center',
    fontSize: 12,
    color: '#7a7d84',
    fontFamily: Font.semibold,
  },
});
