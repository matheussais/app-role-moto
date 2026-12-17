import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent } from '@/constants/theme';
import { formatDuration, formatKm } from '@/lib/stats';
import type { Post } from '@/lib/types';

export function PostCard({ post }: { post: Post }) {
  const { stats } = post;
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      {post.suggested && (
        <ThemedText type="small" themeColor="textSecondary">
          Sugerido para você
        </ThemedText>
      )}
      <View style={styles.row}>
        <Avatar rider={post.author} />
        <View style={{ flex: 1 }}>
          <ThemedText type="smallBold">{post.author.name}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {new Date(post.createdAt).toLocaleDateString('pt-BR')}
          </ThemedText>
        </View>
        {post.suggested && (
          <Pressable style={styles.follow} accessibilityRole="button">
            <ThemedText type="smallBold">Seguir</ThemedText>
          </Pressable>
        )}
      </View>
      <ThemedText style={styles.title}>{post.title}</ThemedText>
      <View style={styles.stats}>
        <Stat label="Distância" value={formatKm(stats.distanceKm)} />
        <Stat label="Tempo" value={formatDuration(stats.movingMinutes)} />
        <Stat label="Média" value={`${stats.avgSpeedKmh} km/h`} />
        <Stat label="Máxima" value={`${stats.maxSpeedKmh} km/h`} />
      </View>
      {post.mediaUris.length > 0 && (
        <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
          {post.mediaUris.map((uri) => (
            <Image key={uri} source={{ uri }} style={styles.media} contentFit="cover" />
          ))}
        </ScrollView>
      )}
      {post.caption ? <ThemedText>{post.caption}</ThemedText> : null}
      {post.tagged.length > 0 && (
        <ThemedText type="small" themeColor="textSecondary">
          Com {post.tagged.map((r) => r.name).join(', ')}
        </ThemedText>
      )}
    </ThemedView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ minWidth: '22%' }}>
      <ThemedText type="smallBold">{value}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, padding: 14, gap: 8, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 22, fontWeight: '700' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  media: { width: 120, height: 120, borderRadius: 10 },
  follow: { borderWidth: 1.5, borderColor: Accent, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
});
