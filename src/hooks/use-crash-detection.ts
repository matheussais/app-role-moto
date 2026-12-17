import { Accelerometer } from 'expo-sensors';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { CrashDetector } from '@/lib/crash-detection';

/**
 * Liga a detecção de queda enquanto o app está aberto e a pessoa está logada.
 * Ao detectar, abre a tela de contagem "Você está bem?".
 */
export function useCrashDetection(enabled: boolean) {
  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;
    const detector = new CrashDetector();
    let gpsSub: Location.LocationSubscription | null = null;
    let open = false;

    Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 2_000 }, (loc) =>
      detector.setSpeed(loc.coords.speed != null ? loc.coords.speed * 3.6 : null, loc.timestamp),
    )
      .then((s) => (gpsSub = s))
      .catch(() => {});

    Accelerometer.setUpdateInterval(50);
    const accelSub = Accelerometer.addListener(({ x, y, z }) => {
      if (open) return;
      if (detector.push({ t: Date.now(), x, y, z })) {
        open = true;
        router.push('/queda');
        setTimeout(() => (open = false), 60_000);
      }
    });

    return () => {
      accelSub.remove();
      gpsSub?.remove();
    };
  }, [enabled]);
}
