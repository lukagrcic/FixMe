import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { supabase, SUPABASE_CONFIGURED } from './supabase';

interface AuthContextValue {
  session: Session | null;
  /** true dok se čita sačuvana sesija sa uređaja */
  loading: boolean;
  /** Vraća poruku greške na srpskom, ili null kad je uspelo. */
  signIn: (email: string, password: string) => Promise<string | null>;
  /** Vraća poruku greške, ili null. needsConfirmation=true ako Supabase traži potvrdu mejla. */
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Prevodi najčešće Supabase greške u poruke razumljive korisniku. */
function translateError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Pogrešan mejl ili lozinka.';
  if (m.includes('email not confirmed')) return 'Mejl još nije potvrđen. Otvorite link koji smo vam poslali.';
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Nalog sa ovim mejlom već postoji. Probajte prijavu.';
  if (m.includes('password') && m.includes('characters')) return 'Lozinka je prekratka (najmanje 6 karaktera).';
  if (m.includes('invalid email') || m.includes('unable to validate email')) return 'Mejl adresa nije ispravna.';
  if (m.includes('rate limit')) return 'Previše pokušaja. Sačekajte malo pa probajte ponovo.';
  if (m.includes('network') || m.includes('fetch')) return 'Nema veze sa serverom. Proverite internet.';
  return 'Nešto nije u redu. Pokušajte ponovo.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(SUPABASE_CONFIGURED);

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      loading,
      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        return error ? translateError(error.message) : null;
      },
      async signUp(email, password) {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) return { error: translateError(error.message), needsConfirmation: false };
        // Bez aktivne sesije posle registracije znači da Supabase čeka potvrdu mejla
        return { error: null, needsConfirmation: !data.session };
      },
      async signOut() {
        await supabase.auth.signOut();
      },
    }),
    [session, loading],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth mora da se koristi unutar AuthProvider');
  return value;
}
