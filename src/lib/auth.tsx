import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** Vero quando non c'è nessuna sessione recuperabile: serve il recupero accesso. */
  needsRecovery: boolean;
  /** Invia un link di accesso all'email dell'account esistente. */
  sendRecoveryLink: (email: string) => Promise<string | null>;
  /** Restituisce un utente valido, ripristinando o rinnovando la sessione se serve. */
  ensureUser: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [needsRecovery, setNeedsRecovery] = useState(false);

  useEffect(() => {
    let active = true;

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return;
      setSession(newSession);
      if (newSession) setNeedsRecovery(false);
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
      // Nessuna sessione salvata: non si creano nuovi utenti. Serve il
      // recupero dell'accesso all'account esistente tramite email.
      setNeedsRecovery(true);
    };

    void initializeSession();

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  // Recupero accesso: invia un link all'email dell'account esistente.
  // Apre il link sul telefono ripristina la sessione, senza creare account.
  const sendRecoveryLink = async (email: string): Promise<string | null> => {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) return 'Inserisci un indirizzo email valido.';
    const { error } = await supabase.auth.signInWithOtp({ email: trimmed });
    if (error) {
      logAuthError('invio del link di accesso', error);
      return 'Invio non riuscito. Controlla la connessione e riprova.';
    }
    return null;
  };

  // Prima di un salvataggio: verifica la sessione sul server (rinnova il token
  // scaduto). Non crea mai nuovi utenti: se la sessione non è recuperabile
  // solleva un errore con un messaggio chiaro e azionabile.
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

    logAuthError('ripristino della sessione prima del salvataggio', freshError ?? undefined);
    throw new Error(sessionUnavailableMessage(freshError ?? undefined));
  };

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, needsRecovery, sendRecoveryLink, ensureUser }}>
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
  return 'Sessione scaduta. Usa il recupero accesso in alto per ricevere un link via email e ripristinarla.';
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve essere usato dentro AuthProvider');
  return ctx;
}
