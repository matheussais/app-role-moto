import { router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OpenRidesNearby } from '@/components/open-rides';
import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Icon } from '@/components/icon';
import { LogoMark } from '@/components/logo';
import { EmptyState, SectionHeader } from '@/components/ui';
import { Accent, BottomTabInset } from '@/constants/theme';
import { useFeed } from '@/lib/posts';

/** Feed público: posts de quem a pessoa segue e alguns sugeridos. */
export default function FeedScreen() {
  const { posts, loading, error, reload } = useFeed();
  // Recarrega quando volta da tela de publicar.
  useFocusEffect(reload);
  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <FlatList
          data={posts}
          keyExtractor={(p) => p.id}
          refreshing={false}
          onRefresh={reload}
          ListEmptyComponent={
            loading ? (
              <ActivityIndicator style={{ marginTop: 40 }} />
            ) : error ? (
              <EmptyState
                icon="alert-circle-outline"
                title="Não deu para carregar o feed"
                text={error}
                action="Tentar de novo"
                onAction={reload}
              />
            ) : (
              <EmptyState
                icon="road-variant"
                title="Nenhum rolê publicado ainda"
                text="Depois do rolê, publique o trajeto com fotos e marque a galera. Os rolês de quem você segue aparecem aqui."
                action="Publicar um rolê"
                onAction={() => router.push('/publicar')}
              />
            )
          }
          contentContainerStyle={[styles.list, { paddingBottom: BottomTabInset + 16 }]}
          ListHeaderComponent={
            <View style={{ gap: 14, marginBottom: 12 }}>
              <View style={styles.top}>
                <LogoMark size={36} />
                <ThemedText type="subtitle" style={{ flex: 1 }}>
                  Feed
                </ThemedText>
                <Pressable
                  onPress={() => router.push('/publicar')}
                  accessibilityRole="button"
                  accessibilityLabel="Publicar um rolê"
                  style={styles.publish}>
                  <Icon name="plus" size={20} color="#fff" />
                  <ThemedText type="smallBold" style={{ color: '#fff' }}>
                    Publicar
                  </ThemedText>
                </Pressable>
              </View>
              <OpenRidesNearby />
              <SectionHeader title="Rolês da galera" hint="De quem você segue e alguns sugeridos" />
            </View>
          }
          renderItem={({ item }) => <PostCard post={item} />}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 14, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  publish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Accent,
    borderRadius: 999,
    paddingHorizontal: 14,
    minHeight: 40,
  },
});
