import Constants from 'expo-constants';
import { Image, type ImageRef } from 'expo-image';
import { AppleMaps, GoogleMaps } from 'expo-maps';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet } from 'react-native';

import { SketchMap } from '@/components/group-map-sketch';
import { Accent } from '@/constants/theme';
import type { LivePosition, Rider } from '@/lib/types';

type LatLng = { latitude: number; longitude: number };

/**
 * Sem chave do Google Maps no app.json, o Google Maps fecha o app no Android.
 * Nesse caso usa o mapa desenhado até a chave ser configurada.
 */
const hasGoogleMapsKey = Constants.expoConfig?.extra?.hasGoogleMapsKey === true;

type Props = {
  riders: Rider[];
  positions: LivePosition[];
  /** Rota planejada do rolê, desenhada para todo o grupo. */
  route?: LatLng[];
  focusId?: string | null;
  onSelect?: (riderId: string) => void;
  /** Parada combinada (posto, comida ou reagrupar), mostrada como pino próprio. */
  meetingPoint?: (LatLng & { name: string }) | null;
};

/** Carrega a foto de cada piloto uma vez, para usar como ícone no mapa. */
function useRiderPhotos(riders: Rider[]) {
  const [photos, setPhotos] = useState<Record<string, ImageRef>>({});
  const key = riders.map((r) => `${r.id}:${r.photoUrl ?? ''}`).join('|');
  useEffect(() => {
    let alive = true;
    riders.forEach((r) => {
      if (!r.photoUrl) return;
      // TODO: recortar em círculo com borda na cor da moto (gerar no servidor ao salvar a foto).
      Image.loadAsync({ uri: r.photoUrl }, { maxWidth: 96, maxHeight: 96 })
        .then((ref) => alive && setPhotos((p) => ({ ...p, [r.id]: ref })))
        .catch(() => {});
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return photos;
}

/**
 * Mapa do grupo: rota planejada em vermelho e cada piloto como bolinha com a foto
 * (ou um pino na cor da moto, sem foto). Apple Maps no iPhone, Google Maps no Android,
 * os dois com o ponto azul do GPS de quem está usando.
 */
export function GroupMap(props: Props) {
  if (Platform.OS === 'android' && !hasGoogleMapsKey) return <SketchMap {...props} />;
  return <NativeGroupMap {...props} />;
}

/**
 * O ponto azul do GPS só pode ser ligado com a permissão de localização dada:
 * no Android, ligar sem ela fecha o app.
 */
function useLocationGranted() {
  const [granted, setGranted] = useState(false);
  useEffect(() => {
    let alive = true;
    Location.requestForegroundPermissionsAsync()
      .then((r) => alive && setGranted(r.status === 'granted'))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return granted;
}

function NativeGroupMap({ riders, positions, route, focusId, onSelect, meetingPoint }: Props) {
  const photos = useRiderPhotos(riders);
  const locationGranted = useLocationGranted();
  const byId = new Map(riders.map((r) => [r.id, r]));
  const focus = positions.find((p) => p.userId === focusId) ?? positions[0] ?? route?.[0];
  const camera = focus
    ? {
        coordinates: { latitude: focus.latitude, longitude: focus.longitude },
        zoom: focusId ? 13 : 10,
      }
    : undefined;

  const pins = positions.map((p) => {
    const r = byId.get(p.userId);
    return {
      id: p.userId,
      coordinates: { latitude: p.latitude, longitude: p.longitude },
      title: r?.name ?? '',
      snippet: r?.bike,
      color: r?.color ?? Accent,
      photo: photos[p.userId],
    };
  });
  const stop = meetingPoint
    ? [
        {
          id: 'parada',
          coordinates: {
            latitude: meetingPoint.latitude,
            longitude: meetingPoint.longitude,
          },
          title: `Parada: ${meetingPoint.name}`,
        },
      ]
    : [];
  const polylines = route?.length ? [{ coordinates: route, color: Accent, width: 6 }] : [];
  const handleClick = (m: { id?: string }) => m.id && m.id !== 'parada' && onSelect?.(m.id);

  if (Platform.OS === 'ios') {
    return (
      <AppleMaps.View
        style={styles.map}
        cameraPosition={camera}
        polylines={polylines}
        properties={{ isMyLocationEnabled: locationGranted }}
        markers={[
          ...pins.filter((p) => !p.photo).map(({ photo: _p, color, ...m }) => ({ ...m, tintColor: color })),
          ...stop.map((m) => ({
            ...m,
            tintColor: '#111',
            systemImage: 'fuelpump.fill',
          })),
        ]}
        annotations={pins
          .filter((p) => p.photo)
          .map((p) => ({
            id: p.id,
            coordinates: p.coordinates,
            title: p.title,
            icon: p.photo,
            backgroundColor: p.color,
          }))}
        onMarkerClick={handleClick}
      />
    );
  }
  return (
    <GoogleMaps.View
      style={styles.map}
      cameraPosition={camera}
      polylines={polylines}
      properties={{ isMyLocationEnabled: locationGranted }}
      markers={[
        ...pins.map(({ photo, color: _c, ...m }) => ({
          ...m,
          ...(photo ? { icon: photo } : {}),
        })),
        ...stop,
      ]}
      onMarkerClick={handleClick}
    />
  );
}

const styles = StyleSheet.create({ map: { flex: 1 } });
