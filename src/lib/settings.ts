// Preferências simples do app, guardadas no celular.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Settings = {
  /** Detecção de queda ligada. */
  crashDetection: boolean;
  /** Abrir o modo pilotagem sozinho quando a moto passa de 20 km/h. */
  autoRideMode: boolean;
};

const KEY = 'preferencias-v1';
let current: Settings = { crashDetection: true, autoRideMode: true };
const listeners = new Set<() => void>();

AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) {
      current = { ...current, ...(JSON.parse(raw) as Partial<Settings>) };
      listeners.forEach((l) => l());
    }
  })
  .catch(() => {});

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  current = { ...current, [key]: value };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(KEY, JSON.stringify(current)).catch(() => {});
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
    () => current,
  );
}
