import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/lib/auth';
import { takePendingInvite } from '@/lib/groups';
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
