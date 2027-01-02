import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** Vero finché non è stato controllato se esiste una sessione salvata. */
  initializing: boolean;
  /** Accesso con email e password dell'account esistente. Restituisce un errore leggibile o null. */
  signIn: (email: string, password: string) => Promise<string | null>;
  /** Restituisce un utente valido, rinnovando la sessione se serve. */
  ensureUser: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let active = true;

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return;
      setSession(newSession);
    });

    const initializeSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) {
        logAuthError('ripristino della sessione', error);
      }
      if (data.session) setSession(data.session);
      setInitializing(false);
    };

    void initializeSession();

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Accesso con email e password dell'account esistente. Non crea account.
  const signIn = async (email: string, password: string): Promise<string | null> => {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) return 'Inserisci un indirizzo email valido.';
    if (!password) return 'Inserisci la password.';
    const { error } = await supabase.auth.signInWithPassword({ email: trimmed, password });
    if (error) {
      logAuthError('accesso con email e password', error);
      if (error.message.toLowerCase().includes('invalid login')) {
        return 'Email o password non corretti. Riprova.';
      }
      return 'Accesso non riuscito. Controlla la connessione e riprova.';
    }
    return null;
  };

  // Prima di un salvataggio: verifica la sessione sul server (rinnova il token
  // scaduto). Non crea mai nuovi utenti.
  const ensureUser = async (): Promise<User> => {
    const { data: fresh, error: freshError } = await supabase.auth.getUser();
    if (!freshError && fresh.user) return fresh.user;

    const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
    if (!refreshError && refreshed.session?.user) {
      setSession(refreshed.session);
      return refreshed.session.user;
    }

    logAuthError('ripristino della sessione prima del salvataggio', freshError ?? undefined);
    throw new Error(sessionUnavailableMessage(freshError ?? undefined));
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, initializing, signIn, ensureUser }}>
      {children}
    </AuthContext.Provider>
  );
}

function logAuthError(stage: string, error?: { message?: string; code?: string }) {
  console.error(`[Supabase Auth] ${stage}:`, {
    message: error?.message ?? 'sconosciuto',
    code: error?.code,
  });
}

// Messaggio comprensibile in base alla causa reale del fallimento.
function sessionUnavailableMessage(error?: { message?: string; code?: string }): string {
  const message = (error?.message ?? '').toLowerCase();
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Connessione a Supabase non riuscita. Controlla la rete e riprova.';
  }
  return 'Sessione scaduta. Accedi di nuovo con email e password.';
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve essere usato dentro AuthProvider');
  return ctx;
}
