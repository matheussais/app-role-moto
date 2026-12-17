// Envio da localização em segundo plano, com o celular no bolso e a tela apagada.
// Este arquivo precisa ser importado no nível mais alto do app (src/app/_layout.tsx)
// para a tarefa existir quando o sistema acordar o app.
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

import { supabase } from './supabase';

export const LOCATION_TASK = 'rolemoto-location';

type TaskData = { locations: Location.LocationObject[] };

TaskManager.defineTask<TaskData>(LOCATION_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length || !supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) return;

  const last = data.locations[data.locations.length - 1];
  // Última posição: é o que o mapa do grupo mostra.
  await supabase.from('live_positions').upsert({
    user_id: userId,
    latitude: last.coords.latitude,
    longitude: last.coords.longitude,
    speed_kmh: last.coords.speed != null ? Math.round(last.coords.speed * 3.6) : null,
    updated_at: new Date(last.timestamp).toISOString(),
  });

  // Durante um rolê, todos os pontos vão para o trajeto.
  const { data: ride } = await supabase
    .from('ride_participants')
    .select('ride_id, rides!inner(ended_at)')
    .eq('user_id', userId)
    .is('rides.ended_at', null)
    .maybeSingle();
  if (ride) {
    await supabase.from('ride_points').insert(
      data.locations.map((l) => ({
        ride_id: ride.ride_id,
        user_id: userId,
        latitude: l.coords.latitude,
        longitude: l.coords.longitude,
        speed_ms: l.coords.speed,
        recorded_at: new Date(l.timestamp).toISOString(),
      })),
    );
  }
});

/** Liga o compartilhamento contínuo. Retorna false se a pessoa negou a permissão. */
export async function startSharingLocation(): Promise<boolean> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return false;
  const bg = await Location.requestBackgroundPermissionsAsync();
  if (bg.status !== 'granted') return false;

  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) return true;
  await Location.startLocationUpdatesAsync(LOCATION_TASK, {
    accuracy: Location.Accuracy.High,
    // A cada ~5 s ou 30 m em movimento; parado, o sistema quase não envia nada.
    timeInterval: 5_000,
    distanceInterval: 30,
    activityType: Location.ActivityType.AutomotiveNavigation,
    pausesUpdatesAutomatically: true,
    showsBackgroundLocationIndicator: true,
    foregroundService: {
      notificationTitle: 'Compartilhando sua localização',
      notificationBody: 'Seu grupo vê onde você está. Pause no app quando quiser.',
      notificationColor: '#e3342b',
    },
  });
  return true;
}

export async function stopSharingLocation() {
  if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
}

export async function isSharingLocation() {
  return Location.hasStartedLocationUpdatesAsync(LOCATION_TASK);
}
