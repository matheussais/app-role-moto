import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useGroupPositions } from '@/hooks/use-group-positions';
import { useRouteInfo } from '@/hooks/use-route-info';
import { locateOnRoute, nextRadar, samplesAlong } from '@/lib/along-route';
import { useActiveGroup } from '@/hooks/use-active-group';
import { useAuth } from '@/lib/auth';
import { setRidePlan, useRidePlan } from '@/lib/ride-plan';
import { ME } from '@/lib/sample-data';
import { distanceKm, formatKm, ridersFarBehind } from '@/lib/stats';

/**
 * Modo pilotagem: tela escura, números grandes e só três botões enormes,
 * para usar de luva e olhar de relance. Nada aqui pede leitura longa.
 */
export default function RideModeScreen() {
  const plan = useRidePlan();
  const group = useActiveGroup();
  const riders = group.riders;
  const myId = useAuth().userId ?? ME.id;
  const positions = useGroupPositions(
    group.groupId ?? '',
    riders.map((r) => r.id),
  );
  const { pois } = useRouteInfo(plan);
  const me = positions.find((p) => p.userId === myId);
  const samples = samplesAlong(plan.points, 0.2);
  const myKm = me ? locateOnRoute(me, samples).km : 0;
  const radar = nextRadar(pois, myKm);
  const behind = ridersFarBehind(positions, 2)
    .map((p) => ({ p, r: riders.find((x) => x.id === p.userId) }))
    .filter((x) => x.r && x.r.id !== myId);
  const meeting = plan.meetingPoint;
  const toMeeting = meeting && me ? distanceKm(me, meeting) : null;

  const regroupHere = () => {
    if (!me) return;
    setRidePlan({
      meetingPoint: {
        latitude: me.latitude,
        longitude: me.longitude,
        name: 'Reagrupar aqui',
        kind: 'reagrupar',
      },
    });
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        <Text style={styles.speed}>{me?.speedKmh ?? 0}</Text>
        <Text style={styles.unit}>km/h</Text>
      </View>

      {radar ? (
        <View style={[styles.banner, { backgroundColor: '#ffd400' }]}>
          <Text style={[styles.bannerText, { color: '#111' }]}>
            Radar {radar.maxSpeedKmh ?? ''} em {Math.max(0, Math.round((radar.km - myKm) * 1000))} m
          </Text>
        </View>
      ) : null}
      {behind.length > 0 ? (
        <View style={[styles.banner, { backgroundColor: '#e3342b' }]}>
          <Text style={styles.bannerText}>
            {behind[0].r!.name} ficou {me ? formatKm(distanceKm(me, behind[0].p)) : 'longe'} para trás
          </Text>
        </View>
      ) : (
        <View style={[styles.banner, { backgroundColor: '#16a37b' }]}>
          <Text style={styles.bannerText}>Grupo todo junto</Text>
        </View>
      )}
      {meeting && toMeeting != null && (
        <Text style={styles.info}>
          Parada: {meeting.name} · {formatKm(toMeeting)}
        </Text>
      )}

      <View style={{ flex: 1 }} />
      <View style={styles.buttons}>
        <Pressable
          style={[styles.big, { backgroundColor: '#2f7de1' }]}
          onPress={regroupHere}
          accessibilityRole="button">
          <Text style={styles.bigText}>Reagrupar aqui</Text>
        </Pressable>
        <Pressable
          style={[styles.big, { backgroundColor: '#3a3f47' }]}
          onPress={() => router.push('/radio')}
          accessibilityRole="button">
          <Text style={styles.bigText}>Rádio</Text>
        </Pressable>
        <Pressable
          style={[styles.big, { backgroundColor: '#e3342b' }]}
          onLongPress={() => router.push('/queda')}
          delayLongPress={800}
          accessibilityRole="button"
          accessibilityHint="Segure para pedir socorro">
          <Text style={styles.bigText}>SOS (segure)</Text>
        </Pressable>
      </View>
      <Pressable onPress={() => router.back()} style={styles.exit} accessibilityRole="button">
        <Text style={styles.exitText}>Sair do modo pilotagem</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', padding: 16, gap: 12 },
  top: { alignItems: 'center', marginTop: 8 },
  speed: { color: '#fff', fontSize: 120, fontWeight: '800', lineHeight: 128 },
  unit: { color: '#9aa1aa', fontSize: 22, fontWeight: '600' },
  banner: { borderRadius: 18, padding: 16, alignItems: 'center' },
  bannerText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
  },
  info: {
    color: '#d6d9de',
    fontSize: 20,
    textAlign: 'center',
    fontWeight: '600',
  },
  buttons: { gap: 12 },
  big: {
    borderRadius: 22,
    minHeight: 84,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  exit: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  exitText: { color: '#9aa1aa', fontSize: 16 },
});
