import { StyleSheet, Text, View } from 'react-native';

import type { LivePosition, Rider, RoutePoint } from '@/lib/types';

type Props = {
  riders: Rider[];
  positions: LivePosition[];
  route?: RoutePoint[];
  focusId?: string | null;
  onSelect?: (riderId: string) => void;
};

/** No navegador não há mapa nativo: mostra um aviso para testar no celular. */
export function GroupMap({ positions, route }: Props) {
  return (
    <View style={styles.box}>
      <Text style={styles.text}>
        O mapa aparece no celular (Expo Go ou build de desenvolvimento).
        {'\n'}
        {positions.length} pilotos · {route?.length ?? 0} pontos no trajeto
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#dfe5dc', padding: 24 },
  text: { textAlign: 'center', color: '#23272d' },
});
