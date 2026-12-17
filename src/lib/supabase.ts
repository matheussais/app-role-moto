import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Sem as variáveis do Supabase o app roda em modo demonstração,
 * com os dados de exemplo de `sample-data.ts`.
 */
export const isDemoMode = !url || !anonKey;

/**
 * Ao gerar o app, o Expo Router avalia as telas no Node (sem `window`), onde o
 * AsyncStorage da web quebra. Nesse caso o cliente não guarda nem renova sessão.
 */
const isServer = process.env.EXPO_OS === 'web' && typeof window === 'undefined';

export const supabase: SupabaseClient | null = isDemoMode
  ? null
  : createClient(url!, anonKey!, {
      auth: {
        storage: isServer ? undefined : AsyncStorage,
        autoRefreshToken: !isServer,
        persistSession: !isServer,
        detectSessionInUrl: false,
        // Login pelo link do e-mail: o link volta para o app com ?code=… (ver src/app/entrar-email.tsx).
        flowType: 'pkce',
      },
    });
