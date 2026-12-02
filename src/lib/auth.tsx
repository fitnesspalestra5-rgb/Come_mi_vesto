import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  enterApp: () => Promise<{ error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? mapAuthError(error.message) : null };
  };

  const signUp = async (email: string, password: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    return { error: error ? mapAuthError(error.message) : null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  const enterApp = async () => {
    if (session) return { error: null };
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error) {
      console.error('Accesso automatico Supabase non riuscito:', error.message);
      return { error: mapAuthError(error.message) };
    }
    if (!data.session) {
      console.error('Accesso automatico Supabase senza sessione:', data);
      return { error: 'Non riesco ad avviare l’accesso automatico. Riprova.' };
    }
    setSession(data.session);
    return { error: null };
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, signIn, signUp, signOut, enterApp }}>
      {children}
    </AuthContext.Provider>
  );
}

function mapAuthError(msg: string): string {
  const normalized = msg.toLowerCase();
  if (normalized.includes('anonymous sign-ins are disabled')) {
    return 'L’accesso automatico non è abilitato su Supabase.';
  }
  if (normalized.includes('failed to fetch') || normalized.includes('network')) {
    return 'Supabase non è raggiungibile. Controlla la connessione e riprova.';
  }
  if (normalized.includes('invalid api key')) {
    return 'La configurazione Supabase non è valida.';
  }
  if (msg.includes('Invalid login credentials')) return 'Credenziali non valide. Controlla email e password.';
  if (msg.includes('User already registered')) return 'Esiste già un account con questa email.';
  if (msg.includes('Password should be at least')) return 'La password deve avere almeno 6 caratteri.';
  return 'Accesso automatico non riuscito. Riprova e controlla la console per il dettaglio.';
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve essere usato dentro AuthProvider');
  return ctx;
}
