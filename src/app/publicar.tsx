import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Accent, BottomTabInset } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useActiveGroup } from '@/hooks/use-active-group';
import { useAuth } from '@/lib/auth';
import { createPost } from '@/lib/posts';
import { useRidePlan } from '@/lib/ride-plan';
import { ME, sampleRoute } from '@/lib/sample-data';
import { isDemoMode } from '@/lib/supabase';
import { formatDuration, formatKm, rideStats } from '@/lib/stats';

/** Publicar o último rolê: fotos e vídeos, marcar a galera e compartilhar. */
export default function PublishScreen() {
  const theme = useTheme();
  const plan = useRidePlan();
  const group = useActiveGroup();
  const myId = useAuth().userId ?? ME.id;
  // TODO: usar o trajeto gravado pelo GPS no rolê. Por enquanto: o rolê planejado.
  const stats = useMemo(
    () =>
      isDemoMode
        ? rideStats(sampleRoute())
        : plan.points.length > 1
          ? {
              distanceKm: plan.distanceKm,
              movingMinutes: plan.durationMin,
              avgSpeedKmh: plan.durationMin ? Math.round(plan.distanceKm / (plan.durationMin / 60)) : 0,
              maxSpeedKmh: 0,
            }
          : null,
    [plan],
  );
  const [title, setTitle] = useState(plan.title || '');
  const [media, setMedia] = useState<{ uri: string; mimeType?: string | null }[]>([]);
  const [busy, setBusy] = useState(false);
  const [tagged, setTagged] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const pickMedia = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      // TODO: vídeos (precisa de player no feed).
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.7,
    });
    if (!res.canceled)
      setMedia((m) => [...m, ...res.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType }))].slice(0, 10));
  };

  const toggleTag = (id: string) => setTagged((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));

  const publish = async () => {
    if (!title.trim() && !caption.trim() && !media.length) {
      setStatus('Coloque um título, uma legenda ou uma foto.');
      return;
    }
    setBusy(true);
    setStatus('Publicando…');
    try {
      await createPost({
        title: title || 'Rolê',
        caption,
        stats,
        route: stats ? plan.points.map((p) => [p.latitude, p.longitude] as [number, number]) : [],
        photos: media,
        taggedIds: tagged,
      });
      setStatus(null);
      router.back();
    } catch (e) {
      setStatus(`Não deu para publicar: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  };

  const shareInstagram = async () => {
    // Por enquanto abre o menu de compartilhar do celular com a primeira mídia.
    // Próximo passo: gerar a arte 9:16 do trajeto e abrir direto o Stories
    // (exige um App ID do Facebook; veja o README).
    if (!media[0] || !(await Sharing.isAvailableAsync())) {
      setStatus('Escolha ao menos uma foto para compartilhar.');
      return;
    }
    await Sharing.shareAsync(media[0].uri, { dialogTitle: 'Compartilhar o rolê' });
  };

  return (
    <ThemedView style={{ flex: 1 }}>
      <SafeAreaView edges={[]} style={{ flex: 1 }}>
        <KeyboardAwareScrollView
          bottomOffset={24}
          contentContainerStyle={[styles.body, { paddingBottom: BottomTabInset + 24 }]}>
          <ThemedText type="smallBold">Título</ThemedText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Ex.: Rolê pra Campos do Jordão"
            placeholderTextColor={theme.textSecondary}
            style={[styles.input, styles.titleInput, { color: theme.text, borderColor: theme.backgroundSelected }]}
          />
          {stats && (
            <ThemedText themeColor="textSecondary">
              {formatKm(stats.distanceKm)} · {formatDuration(stats.movingMinutes)} · média {stats.avgSpeedKmh} km/h
              {stats.maxSpeedKmh ? ` · máx. ${stats.maxSpeedKmh} km/h` : ''}
            </ThemedText>
          )}

          <ThemedText type="smallBold">Fotos e vídeos</ThemedText>
          <ScrollView horizontal contentContainerStyle={{ gap: 6 }}>
            {media.map((m) => (
              <Pressable
                key={m.uri}
                onLongPress={() => setMedia((all) => all.filter((x) => x.uri !== m.uri))}
                accessibilityHint="Segure para tirar a foto">
                <Image source={{ uri: m.uri }} style={styles.thumb} contentFit="cover" />
              </Pressable>
            ))}
            <Pressable onPress={pickMedia} style={[styles.thumb, styles.add]} accessibilityRole="button">
              <ThemedText type="subtitle">+</ThemedText>
            </Pressable>
          </ScrollView>

          <ThemedText type="smallBold">Marcar a galera</ThemedText>
          {group.riders.filter((r) => r.id !== myId).length === 0 && (
            <ThemedText type="small" themeColor="textSecondary">
              Quando a galera entrar no seu grupo, dá para marcar aqui.
            </ThemedText>
          )}
          <View style={styles.tags}>
            {group.riders
              .filter((r) => r.id !== myId)
              .map((r) => {
                const on = tagged.includes(r.id);
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => toggleTag(r.id)}
                    style={[styles.tag, on && { borderColor: Accent }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}>
                    <Avatar rider={r} size={24} />
                    <ThemedText type="small">{r.name}</ThemedText>
                  </Pressable>
                );
              })}
          </View>

          <ThemedText type="smallBold">Legenda</ThemedText>
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder="Como foi o rolê?"
            placeholderTextColor={theme.textSecondary}
            multiline
            style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
          />

          <Pressable
            onPress={publish}
            disabled={busy}
            style={[styles.btn, busy && { opacity: 0.6 }]}
            accessibilityRole="button">
            <ThemedText style={styles.btnText}>{busy ? 'Publicando…' : 'Publicar no feed'}</ThemedText>
          </Pressable>
          <Pressable onPress={shareInstagram} style={[styles.btn, styles.btnAlt]} accessibilityRole="button">
            <ThemedText style={{ fontWeight: '600' }}>Compartilhar no Instagram</ThemedText>
          </Pressable>
          {status && (
            <ThemedText type="small" themeColor="textSecondary">
              {status}
            </ThemedText>
          )}
        </KeyboardAwareScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 10 },
  thumb: { width: 96, height: 96, borderRadius: 12 },
  titleInput: { minHeight: 0 },
  add: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#999',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#ccc',
    borderRadius: 99,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 12,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 10,
    minHeight: 80,
    fontSize: 16,
  },
  btn: {
    backgroundColor: Accent,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
  },
  btnAlt: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#ccc',
  },
  btnText: { color: '#fff', fontWeight: '600' },
});
