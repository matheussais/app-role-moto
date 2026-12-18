import {
  createAudioPlayer,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sendClip, useRadioClips, type RadioClip } from '@/lib/radio';
import { useActiveGroup } from '@/hooks/use-active-group';
import { isDemoMode } from '@/lib/supabase';

/**
 * Rádio do comboio: segura o botão e fala, solta e o áudio vai para a galera.
 * Tela escura e botão enorme, como o modo pilotagem, para usar de luva.
 * Melhor com fone no capacete (intercomunicador Bluetooth).
 */
export default function RadioScreen() {
  const group = useActiveGroup();
  const groupId = group.groupId ?? '';
  const riders = group.riders;
  const [autoPlay, setAutoPlay] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 200);
  const player = useRef<ReturnType<typeof createAudioPlayer> | null>(null);

  const play = (c: RadioClip) => {
    if (!c.url) return;
    player.current?.remove();
    const p = createAudioPlayer({ uri: c.url });
    player.current = p;
    setPlaying(c.id);
    p.play();
    setTimeout(() => setPlaying((cur) => (cur === c.id ? null : cur)), (c.durationSec + 0.5) * 1000);
  };

  const { clips, addLocal } = useRadioClips(groupId, (c) => autoPlay && play(c));

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      allowsRecording: true,
      shouldPlayInBackground: true,
    }).catch(() => {});
    return () => player.current?.remove();
  }, []);

  const start = async () => {
    setError(null);
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) return setError('Libere o microfone nos ajustes do celular para usar o rádio.');
    await recorder.prepareToRecordAsync();
    recorder.record();
  };

  const stop = async () => {
    if (!state.isRecording) return;
    const secs = state.durationMillis / 1000;
    await recorder.stop();
    if (!recorder.uri || secs < 0.6) return; // toque acidental
    if (!groupId && !isDemoMode) {
      setError('Entre em um grupo para falar no rádio.');
      return;
    }
    try {
      addLocal(await sendClip(groupId, recorder.uri, secs));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não deu para enviar o áudio.');
    }
  };

  const talking = state.isRecording;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>Rádio do comboio</Text>
        <Text style={styles.sub}>
          {group.name || 'Sem grupo'} · {riders.length} na escuta
        </Text>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 8, padding: 16 }}>
        {clips.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => play(c)}
            disabled={!c.url}
            accessibilityRole="button"
            accessibilityLabel={`Áudio de ${c.userName}, ${Math.round(c.durationSec)} segundos`}
            style={[styles.clip, playing === c.id && styles.clipOn]}>
            <Text style={styles.clipWho}>
              {c.userName} ·{' '}
              {new Date(c.createdAt).toLocaleTimeString('pt-BR', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>
            <Text style={styles.clipText}>
              {c.sampleText ? `“${c.sampleText}”` : `▶ Áudio de ${Math.max(1, Math.round(c.durationSec))} s`}
            </Text>
          </Pressable>
        ))}
        {isDemoMode && (
          <Text style={styles.note}>Falas de exemplo. Com o app configurado, você ouve a galera de verdade.</Text>
        )}
      </ScrollView>

      {error && <Text style={styles.error}>{error}</Text>}
      <View style={styles.row}>
        <Text style={styles.sub}>Tocar sozinho quando chegar áudio</Text>
        <Switch value={autoPlay} onValueChange={setAutoPlay} />
      </View>

      <Pressable
        onPressIn={start}
        onPressOut={stop}
        accessibilityRole="button"
        accessibilityLabel="Segure para falar com o grupo"
        style={[styles.ptt, talking && styles.pttOn]}>
        <Text style={styles.pttText}>
          {talking ? `Falando… ${Math.round(state.durationMillis / 1000)} s` : 'Segure para falar'}
        </Text>
      </Pressable>
      <Pressable onPress={() => router.back()} style={styles.exit} accessibilityRole="button">
        <Text style={styles.exitText}>Voltar</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  header: { paddingHorizontal: 16, paddingTop: 8 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800' },
  sub: { color: '#9ca3af', fontSize: 15 },
  clip: { backgroundColor: '#18181b', borderRadius: 16, padding: 14, gap: 4 },
  clipOn: { borderWidth: 2, borderColor: '#22c55e' },
  clipWho: { color: '#9ca3af', fontSize: 14, fontWeight: '600' },
  clipText: { color: '#fff', fontSize: 18 },
  note: { color: '#6b7280', fontSize: 13, textAlign: 'center', marginTop: 4 },
  error: { color: '#f87171', paddingHorizontal: 16, fontSize: 15 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  ptt: {
    margin: 16,
    marginBottom: 8,
    height: 150,
    borderRadius: 32,
    backgroundColor: '#e3342b',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pttOn: { backgroundColor: '#16a34a' },
  pttText: { color: '#fff', fontSize: 28, fontWeight: '800' },
  exit: { alignItems: 'center', padding: 14 },
  exitText: { color: '#9ca3af', fontSize: 18, fontWeight: '600' },
});
