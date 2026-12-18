import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import * as SplashScreen from 'expo-splash-screen';
import { Barlow_500Medium } from '@expo-google-fonts/barlow/500Medium';
import { Barlow_600SemiBold } from '@expo-google-fonts/barlow/600SemiBold';
import { Barlow_700Bold } from '@expo-google-fonts/barlow/700Bold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { useFonts } from 'expo-font';
import { useEffect } from 'react';
import { ScrollView, Text, useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Accent, Colors, Font } from '@/constants/theme';
import { UpdateBanner } from '@/components/update-banner';
import { AuthProvider, useAuth } from '@/lib/auth';
import { useSportChoice } from '@/lib/sport';
import { useCrashDetection } from '@/hooks/use-crash-detection';
import { takePendingInvite } from '@/lib/groups';
import { useSettings } from '@/lib/settings';
// Registra a tarefa de localização em segundo plano antes de qualquer tela.
import '@/lib/location-task';

SplashScreen.preventAutoHideAsync();

// Tema de navegação com as cores do app (cabeçalhos, fundo das telas).
const navTheme = (dark: boolean) => {
  const base = dark ? DarkTheme : DefaultTheme;
  const c = Colors[dark ? 'dark' : 'light'];
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: Accent,
      background: c.background,
      card: c.background,
      text: c.text,
      border: c.backgroundSelected,
    },
  };
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    Barlow_500Medium,
    Barlow_600SemiBold,
    Barlow_700Bold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
  });
  // Mantém a tela de abertura até as fontes carregarem (evita "pular" a fonte).
  if (!fontsLoaded) return null;
  return (
    <KeyboardProvider>
      <ThemeProvider value={navTheme(colorScheme === 'dark')}>
        <AuthProvider>
          <AnimatedSplashOverlay />
          <RootStack />
          <UpdateBanner />
        </AuthProvider>
      </ThemeProvider>
    </KeyboardProvider>
  );
}

function RootStack() {
  const { loading, signedIn } = useAuth();
  const sportChoice = useSportChoice();
  const { crashDetection } = useSettings();
  useCrashDetection(signedIn && crashDetection);

  // Quem abriu um convite antes de entrar volta para ele logo depois do login.
  useEffect(() => {
    if (!signedIn) return;
    takePendingInvite().then((code) => {
      if (code) router.push({ pathname: '/entrar/[codigo]', params: { codigo: code } });
    });
  }, [signedIn]);

  if (loading || !sportChoice.loaded) return null;

  return (
    <Stack
      screenOptions={{
        headerBackTitle: 'Voltar',
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: Font.display, fontSize: 21 },
        headerBackTitleStyle: { fontFamily: Font.semibold },
      }}>
      <Stack.Protected guard={signedIn && sportChoice.id == null}>
        <Stack.Screen name="categoria" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && sportChoice.id != null}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="trocar-categoria" options={{ title: 'Categoria', presentation: 'modal' }} />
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
      <Stack.Screen name="entrar-email" options={{ headerShown: false }} />
    </Stack>
  );
}

/**
 * Se alguma tela quebrar, mostra o erro em vez de fechar o app,
 * para a pessoa poder mandar um print.
 */
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 80, gap: 16 }}>
      <Text style={{ fontSize: 22, fontWeight: '700' }}>Algo deu errado</Text>
      <Text selectable style={{ fontSize: 14 }}>
        {error.name}: {error.message}
      </Text>
      <Text selectable style={{ fontSize: 11, color: '#666' }}>
        {error.stack?.split('\n').slice(0, 12).join('\n')}
      </Text>
      <Text onPress={() => retry()} style={{ fontSize: 18, color: '#FF6A13', fontWeight: '700' }}>
        Tentar de novo
      </Text>
    </ScrollView>
  );
}
