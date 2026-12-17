import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { Icon, type IconName } from '@/components/icon';
import { RouteThumb } from '@/components/route-thumb';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Tag } from '@/components/ui';
import { Brand } from '@/constants/brand';
import { Accent, Font } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatDuration, formatKm } from '@/lib/stats';
import type { Post } from '@/lib/types';

/** Post de rolê no estilo de atividade: mapa do trajeto, números grandes, fotos e a galera marcada. */
export function PostCard({ post }: { post: Post }) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [liked, setLiked] = useState(false);
  const { stats } = post;
  const mapW = Math.min(width, 520) - 28 - 28;
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.row}>
        <Avatar rider={post.author} size={42} />
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold" style={{ fontSize: 16 }}>
            {post.author.name}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {new Date(post.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })} ·{' '}
            {post.author.bike}
          </ThemedText>
        </View>
        {post.suggested ? (
          <Pressable style={styles.follow} accessibilityRole="button">
            <ThemedText type="smallBold" style={{ color: '#fff' }}>
              Seguir
            </ThemedText>
          </Pressable>
        ) : null}
      </View>
      {post.suggested && <Tag label="SUGERIDO PARA VOCÊ" color={Brand.info} />}
      <ThemedText style={styles.title}>{post.title}</ThemedText>
      <View style={styles.stats}>
        <Stat label="Distância" value={formatKm(stats.distanceKm)} />
        <Stat label="Tempo" value={formatDuration(stats.movingMinutes)} />
        <Stat label="Média" value={`${stats.avgSpeedKmh}`} unit="km/h" />
        <Stat label="Máxima" value={`${stats.maxSpeedKmh}`} unit="km/h" />
      </View>
      {post.route.length > 1 && (
        <RouteThumb points={post.route.map((p) => [p.latitude, p.longitude])} width={mapW} height={170} />
      )}
      {post.mediaUris.length > 0 && (
        <ScrollView horizontal contentContainerStyle={{ gap: 6 }} showsHorizontalScrollIndicator={false}>
          {post.mediaUris.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.media} contentFit="cover" />
          ))}
        </ScrollView>
      )}
      {post.caption ? <ThemedText>{post.caption}</ThemedText> : null}
      {post.tagged.length > 0 && (
        <View style={styles.row}>
          <View style={{ flexDirection: 'row' }}>
            {post.tagged.slice(0, 5).map((r, i) => (
              <View key={r.id} style={[styles.face, { marginLeft: i ? -8 : 0, borderColor: theme.backgroundElement }]}>
                <Avatar rider={r} size={24} />
              </View>
            ))}
          </View>
          <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }} numberOfLines={1}>
            Com {post.tagged.map((r) => r.name).join(', ')}
          </ThemedText>
        </View>
      )}
      <View style={[styles.actions, { borderTopColor: theme.backgroundSelected }]}>
        <Action
          icon="hand-peace"
          label={liked ? 'Salve!' : 'Mandar salve'}
          active={liked}
          onPress={() => setLiked((v) => !v)}
        />
        <Action icon="comment-outline" label="Comentar" onPress={() => {}} />
        <Action icon="instagram" label="Stories" onPress={() => {}} />
      </View>
    </ThemedView>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <View style={{ flex: 1 }}>
      <ThemedText type="small" themeColor="textSecondary" style={{ fontSize: 12 }}>
        {label}
      </ThemedText>
      <ThemedText style={styles.statValue}>
        {value}
        {unit ? <ThemedText style={styles.statUnit}> {unit}</ThemedText> : null}
      </ThemedText>
    </View>
  );
}

function Action({
  icon,
  label,
  active,
  onPress,
}: {
  icon: IconName;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const color = active ? Accent : theme.textSecondary;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.action} hitSlop={6}>
      <Icon name={icon} size={20} color={color} />
      <ThemedText type="small" style={{ color, fontWeight: '700' }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 14, gap: 10, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: Font.display, fontSize: 26, lineHeight: 30 },
  stats: { flexDirection: 'row', gap: 8 },
  statValue: { fontFamily: Font.display, fontSize: 22, lineHeight: 26 },
  statUnit: { fontFamily: Font.semibold, fontSize: 12 },
  media: { width: 120, height: 120, borderRadius: 14 },
  follow: { backgroundColor: Accent, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 6 },
  face: { borderRadius: 14, borderWidth: 2 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingHorizontal: 4 },
});
