import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import * as Linking from 'expo-linking';

import { isDemoMode, supabase } from './supabase';

type AuthState = {
  /** Ainda lendo a sessão salva no celular. */
  loading: boolean;
  signedIn: boolean;
  userId: string | null;
  email: string | null;
  /** Envia um código de 6 dígitos para o e-mail. */
  sendCode: (email: string) => Promise<void>;
  /** Confere o código e entra. */
  verifyCode: (email: string, code: string) => Promise<void>;
  /** Termina o login quando a pessoa toca no link do e-mail. */
  finishEmailLink: (code: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [demoEmail, setDemoEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(!isDemoMode);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const value: AuthState = {
    loading,
    signedIn: isDemoMode ? demoEmail != null : session != null,
    userId: isDemoMode ? (demoEmail ? 'mt' : null) : (session?.user.id ?? null),
    email: isDemoMode ? demoEmail : (session?.user.email ?? null),
    async sendCode(email) {
      if (!supabase) return;
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        // O e-mail padrão do Supabase (plano grátis) manda um link. Ele abre o app nesta tela.
        options: { emailRedirectTo: Linking.createURL('/entrar-email') },
      });
      if (error) throw new Error(translateError(error.message));
    },
    async verifyCode(email, code) {
      if (!supabase) {
        // Modo demonstração: qualquer código de 6 dígitos entra.
        if (!/^\d{6}$/.test(code)) throw new Error('Digite os 6 números do código.');
        setDemoEmail(email);
        return;
      }
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: code.trim(),
        type: 'email',
      });
      if (error) throw new Error(translateError(error.message));
    },
    async finishEmailLink(code) {
      if (!supabase) return;
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) throw new Error(translateError(error.message));
    },
    async signOut() {
      if (!supabase) return setDemoEmail(null);
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fora do AuthProvider');
  return ctx;
}

function translateError(msg: string) {
  if (/code verifier|both auth code/i.test(msg))
    return 'Abra o link no mesmo celular em que você pediu para entrar, ou peça outro.';
  if (/expired|invalid/i.test(msg)) return 'Link ou código inválido ou vencido. Peça outro.';
  if (/rate limit|too many/i.test(msg)) return 'Muitas tentativas. Espere um minuto e tente de novo.';
  return msg;
}
