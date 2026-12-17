import { router } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { OpenRidesNearby } from '@/components/open-rides';
import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui';
import { BottomTabInset } from '@/constants/theme';
import { SAMPLE_POSTS } from '@/lib/sample-data';

/** Feed público: posts de quem a pessoa segue e alguns sugeridos. */
export default function FeedScreen() {
  // TODO: buscar no Supabase (view `feed_posts`) com paginação.
  const posts = SAMPLE_POSTS;
  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <FlatList
          data={posts}
          keyExtractor={(p) => p.id}
          contentContainerStyle={[styles.list, { paddingBottom: BottomTabInset + 16 }]}
          ListHeaderComponent={
            <View style={{ gap: 10, marginBottom: 8 }}>
              <ThemedText type="subtitle">Feed</ThemedText>
              <Button label="Publicar um rolê" onPress={() => router.push('/publicar')} />
              <OpenRidesNearby />
              <ThemedText type="smallBold" style={{ marginTop: 4 }}>
                Publicações
              </ThemedText>
            </View>
          }
          renderItem={({ item }) => <PostCard post={item} />}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({ list: { padding: 14, gap: 4 } });
