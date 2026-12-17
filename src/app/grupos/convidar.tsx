import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Share, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button, ErrorText } from '@/components/ui';
import { inviteMessage, shareInviteOnWhatsApp } from '@/lib/groups';

export default function InviteScreen() {
  const { name = '', code = '' } = useLocalSearchParams<{ name: string; code: string }>();
  const [error, setError] = useState<string | null>(null);
  const group = { name, inviteCode: code };

  return (
    <ThemedView style={styles.body}>
      <ThemedText type="subtitle">{name}</ThemedText>
      <ThemedText themeColor="textSecondary">Código do convite</ThemedText>
      <ThemedText style={styles.code} selectable accessibilityLabel={`Código ${code.split('').join(' ')}`}>
        {code}
      </ThemedText>

      <Button
        label="Convidar pelo WhatsApp"
        onPress={() => shareInviteOnWhatsApp(group).catch(() => setError('Não deu para abrir o WhatsApp.'))}
      />
      <Button
        label="Compartilhar de outro jeito"
        variant="secondary"
        onPress={() => Share.share({ message: inviteMessage(group) })}
      />
      <Button label="Pronto" variant="secondary" onPress={() => router.dismissTo('/grupos')} />
      <ErrorText>{error}</ErrorText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, padding: 20, gap: 12 },
  code: { fontSize: 40, lineHeight: 48, fontWeight: '700', letterSpacing: 6, marginBottom: 8 },
});
