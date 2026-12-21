import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  signOut: () => Promise<void>;
  /** Restituisce un utente valido, ripristinando o rinnovando la sessione se serve. */
  ensureUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    let active = true;

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (active) setSession(newSession);
    });

    const initializeSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (!active) return;
      if (error) {
        logAuthError('ripristino della sessione', error);
      }
      if (data.session) {
        setSession(data.session);
        return;
      }

      const { data: anonymousData, error: anonymousError } = await supabase.auth.signInAnonymously();
      if (!active) return;
      if (anonymousError) {
        logAuthError('accesso anonimo automatico', anonymousError);
        return;
      }
      setSession(anonymousData.session);
    };

    void initializeSession();

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) logAuthError('disconnessione', error);
    setSession(null);
  };

  // Prima di un salvataggio: verifica la sessione sul server (rinnova il token
  // scaduto), poi prova il rinnovo esplicito e solo come ultima istanza crea
  // un nuovo accesso anonimo, così i capi esistenti restano collegati.
  // In caso di fallimento solleva un errore con un messaggio chiaro e azionabile.
  const ensureUser = async (): Promise<User> => {
    const { data: fresh, error: freshError } = await supabase.auth.getUser();
    if (!freshError && fresh.user) return fresh.user;

    const { data: existing } = await supabase.auth.getSession();
    if (existing.session) {
      const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
      if (!refreshError && refreshed.session?.user) {
        setSession(refreshed.session);
        return refreshed.session.user;
      }
    }

    const { data: anonData, error: anonError } = await supabase.auth.signInAnonymously();
    if (!anonError && anonData.session?.user) {
      setSession(anonData.session);
      return anonData.session.user;
    }
    const cause = freshError ?? anonError;
    logAuthError('ripristino della sessione prima del salvataggio', cause ?? { message: 'nessuna sessione disponibile' });
    throw new Error(sessionUnavailableMessage(cause));
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, signOut, ensureUser }}>
      {children}
    </AuthContext.Provider>
  );
}

function logAuthError(stage: string, error: { message: string; code?: string }) {
  console.error(`[Supabase Auth] ${stage}:`, {
    message: error.message,
    code: error.code,
  });
}

// Messaggio comprensibile in base alla causa reale del fallimento.
function sessionUnavailableMessage(error?: { message?: string; code?: string }): string {
  const message = (error?.message ?? '').toLowerCase();
  if (message.includes('anonymous') || message.includes('anonymous sign-ins')) {
    return 'L\'accesso automatico non è abilitato su Supabase: attiva "Allow anonymous sign-ins" nel pannello Supabase (Authentication → Sign In) e riprova.';
  }
  if (message.includes('failed to fetch') || message.includes('network')) {
    return 'Connessione a Supabase non riuscita. Controlla la rete e riprova.';
  }
  return 'Sessione non disponibile in questo momento. Controlla la connessione e riprova.';
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve essere usato dentro AuthProvider');
  return ctx;
}
