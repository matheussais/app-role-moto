import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/lib/auth';
import { useCrashDetection } from '@/hooks/use-crash-detection';
import { takePendingInvite } from '@/lib/groups';
import { useSettings } from '@/lib/settings';
// Registra a tarefa de localização em segundo plano antes de qualquer tela.
import '@/lib/location-task';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <AnimatedSplashOverlay />
        <RootStack />
      </AuthProvider>
    </ThemeProvider>
  );
}

function RootStack() {
  const { loading, signedIn } = useAuth();
  const { crashDetection } = useSettings();
  useCrashDetection(signedIn && crashDetection);

  // Quem abriu um convite antes de entrar volta para ele logo depois do login.
  useEffect(() => {
    if (!signedIn) return;
    takePendingInvite().then((code) => {
      if (code) router.push({ pathname: '/entrar/[codigo]', params: { codigo: code } });
    });
  }, [signedIn]);

  if (loading) return null;

  return (
    <Stack screenOptions={{ headerBackTitle: 'Voltar' }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="grupos/index" options={{ title: 'Meus grupos' }} />
        <Stack.Screen name="grupos/novo" options={{ title: 'Novo grupo', presentation: 'modal' }} />
        <Stack.Screen name="grupos/convidar" options={{ title: 'Convidar a galera', presentation: 'modal' }} />
        <Stack.Screen name="publicar" options={{ title: 'Publicar rolê' }} />
        <Stack.Screen name="queda" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="explorar/novo-role" options={{ title: 'Planejar rolê' }} />
        <Stack.Screen name="explorar/eventos" options={{ title: 'Calendário de rolês' }} />
        <Stack.Screen name="explorar/oficinas" options={{ title: 'Oficinas da comunidade' }} />
        <Stack.Screen name="explorar/marketplace" options={{ title: 'Marketplace' }} />
        <Stack.Screen name="explorar/clubes" options={{ title: 'Moto clubes' }} />
        <Stack.Screen name="clube/[id]" options={{ title: 'Moto clube' }} />
        <Stack.Screen name="evento/novo" options={{ title: 'Novo evento de rolê' }} />
        <Stack.Screen name="evento/[id]" options={{ title: 'Evento de rolê' }} />
        <Stack.Screen name="role/na-rota" options={{ title: 'No caminho' }} />
        <Stack.Screen name="pilotagem" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="radio" options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        <Stack.Screen name="conquistas" options={{ title: 'Conquistas' }} />
        <Stack.Screen name="estatisticas" options={{ title: 'Estatísticas da moto' }} />
        <Stack.Screen name="garagem/moto-nova" options={{ title: 'Cadastrar moto' }} />
        <Stack.Screen name="garagem/manutencao" options={{ title: 'Registrar manutenção', presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>
      {/* Aberta com ou sem login: sem login, guarda o convite e manda entrar. */}
      <Stack.Screen name="entrar/[codigo]" options={{ title: 'Convite' }} />
    </Stack>
  );
}
