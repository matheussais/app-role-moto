import { FlatList, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostCard } from '@/components/post-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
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
          ListHeaderComponent={<ThemedText type="subtitle">Feed</ThemedText>}
          renderItem={({ item }) => <PostCard post={item} />}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({ list: { padding: 14, gap: 4 } });
