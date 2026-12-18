import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { joinGroupByCode, listMyGroups, normalizeCode, type Group } from '@/lib/groups';

export default function MyGroupsScreen() {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Recarrega ao voltar para a tela (por exemplo, depois de criar um grupo).
  useFocusEffect(
    useCallback(() => {
      listMyGroups()
        .then(setGroups)
        .catch(() => setError('Não deu para carregar seus grupos. Confira a internet.'));
    }, []),
  );

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      await joinGroupByCode(code);
      setCode('');
      setGroups(await listMyGroups());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para entrar no grupo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <FlatList
        renderScrollComponent={(props) => <KeyboardAwareScrollView {...props} bottomOffset={24} />}
        data={groups ?? []}
        keyExtractor={(g) => g.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          groups ? (
            <ThemedText themeColor="textSecondary">
              Você ainda não está em nenhum grupo. Crie um ou entre com o código de um convite.
            </ThemedText>
          ) : undefined
        }
        renderItem={({ item }) => (
          <ThemedView type="backgroundElement" style={styles.card}>
            <View style={{ flex: 1 }}>
              <ThemedText type="smallBold">{item.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {item.memberCount} {item.memberCount === 1 ? 'piloto' : 'pilotos'}
                {item.role === 'admin' ? ' · você é admin' : ''}
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              style={styles.invite}
              onPress={() =>
                router.push({
                  pathname: '/grupos/convidar',
                  params: { name: item.name, code: item.inviteCode },
                })
              }>
              <ThemedText type="smallBold">Convidar</ThemedText>
            </Pressable>
          </ThemedView>
        )}
        ListFooterComponent={
          <View style={{ gap: 10, marginTop: 12 }}>
            <Button label="Criar grupo" onPress={() => router.push('/grupos/novo')} />
            <ThemedText type="smallBold" style={{ marginTop: 12 }}>
              Recebeu um convite?
            </ThemedText>
            <Field
              value={code}
              onChangeText={(t) => setCode(normalizeCode(t).slice(0, 6))}
              placeholder="Código de 6 letras"
              autoCapitalize="characters"
              autoCorrect={false}
              accessibilityLabel="Código do convite"
            />
            <Button
              label="Entrar no grupo"
              variant="secondary"
              busy={busy}
              disabled={code.length !== 6}
              onPress={join}
            />
            <ErrorText>{error}</ErrorText>
          </View>
        }
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 10 },
  card: { borderRadius: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 },
  invite: { paddingHorizontal: 12, paddingVertical: 10, minHeight: 44, justifyContent: 'center' },
});
