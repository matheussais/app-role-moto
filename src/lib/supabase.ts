import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Endereço e chave pública (publishable) do Supabase do Rotta. A chave pública é
 * feita para ir dentro do app; quem protege os dados são as regras (RLS) do banco.
 * Ficam aqui, e não só em variáveis, porque as atualizações pelo ar (EAS Update)
 * também precisam delas. Dá para trocar com EXPO_PUBLIC_SUPABASE_URL/ANON_KEY.
 */
const ROTTA_SUPABASE_URL = 'https://rhjnngcpjxhbnqpyafnx.supabase.co';
const ROTTA_SUPABASE_KEY = 'sb_publishable_wpaHpLk9jVDpXshsGBHdNQ_qyhv_7AY';

/** EXPO_PUBLIC_DEMO=1 força o modo demonstração (prints e testes no navegador). */
const forceDemo = process.env.EXPO_PUBLIC_DEMO === '1';
const url = forceDemo ? undefined : (process.env.EXPO_PUBLIC_SUPABASE_URL ?? ROTTA_SUPABASE_URL);
const anonKey = forceDemo ? undefined : (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ROTTA_SUPABASE_KEY);

/**
 * Sem Supabase o app roda em modo demonstração,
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
