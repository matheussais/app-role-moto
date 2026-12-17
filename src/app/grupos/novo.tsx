import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText, Field } from '@/components/ui';
import { createGroup } from '@/lib/groups';

export default function NewGroupScreen() {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const g = await createGroup(name);
      // Logo depois de criar, já oferece o convite.
      router.replace({ pathname: '/grupos/convidar', params: { name: g.name, code: g.inviteCode } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para criar o grupo.');
      setBusy(false);
    }
  };

  return (
    <ThemedView style={styles.body}>
      <ThemedText type="smallBold">Nome do grupo</ThemedText>
      <Field
        value={name}
        onChangeText={setName}
        placeholder="Ex.: Bonde da Serra"
        maxLength={40}
        autoFocus
        accessibilityLabel="Nome do grupo"
        onSubmitEditing={create}
        returnKeyType="done"
      />
      <ThemedText type="small" themeColor="textSecondary">
        Você vai ser o administrador. Quem entrar no grupo vê sua localização, e você vê a de todos.
      </ThemedText>
      <Button label="Criar e convidar" busy={busy} disabled={name.trim().length < 2} onPress={create} />
      <ErrorText>{error}</ErrorText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({ body: { flex: 1, padding: 20, gap: 12 } });
