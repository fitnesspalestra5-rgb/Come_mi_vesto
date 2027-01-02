import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  /** Vero quando non c'è nessuna sessione recuperabile: serve il recupero accesso. */
  needsRecovery: boolean;
  /** Messaggio dedotto da un eventuale errore nel link di accesso aperto. */
  recoveryNotice: string | null;
  /** Invia un link di accesso all'email dell'account esistente. */
  sendRecoveryLink: (email: string) => Promise<string | null>;
  /** Restituisce un utente valido, ripristinando o rinnovando la sessione se serve. */
  ensureUser: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [needsRecovery, setNeedsRecovery] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!active) return;
      setSession(newSession);
      if (newSession) setNeedsRecovery(false);
    });

    const initializeSession = async () => {
      // Se il link aperto riporta un errore (es. link già usato o scaduto),
      // mostriamolo invece di lasciare la schermata muta senza sessione.
      const urlError = readAuthUrlError();
      if (urlError) setRecoveryNotice(recoveryNoticeFor(urlError));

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
  // emailRedirectTo porta la verifica di nuovo sull'app (qualsiasi sia il
  // browser che apre il link), così la sessione nasce nel browser giusto.
  // shouldCreateUser: false garantisce che nessun account nuovo venga creato.
  const sendRecoveryLink = async (email: string): Promise<string | null> => {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) return 'Inserisci un indirizzo email valido.';
    const { error } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: {
        emailRedirectTo: `${window.location.origin}/`,
        shouldCreateUser: false,
      },
    });
    if (error) {
      logAuthError('invio del link di accesso', error);
      return 'Invio non riuscito. Controlla la connessione e riprova.';
    }
    setRecoveryNotice(null);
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
    <AuthContext.Provider
      value={{ session, user: session?.user ?? null, needsRecovery, recoveryNotice, sendRecoveryLink, ensureUser }}
    >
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

// Il link di accesso può tornare all'app con un errore nei parametri di query
// o di fragment (es. token già usato aprendolo in un secondo browser).
function readAuthUrlError(): string | null {
  const query = new URLSearchParams(window.location.search);
  const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const description = query.get('error_description') ?? fragment.get('error_description');
  if (!description) return null;
  window.history.replaceState({}, '', window.location.pathname);
  return description;
}

function recoveryNoticeFor(description: string): string {
  const lower = description.toLowerCase();
  if (lower.includes('expired') || lower.includes('invalid') || lower.includes('used') || lower.includes('access_denied')) {
    return 'Il link di accesso è già stato usato o è scaduto: ogni link funziona una sola volta. Richiedi un nuovo link qui sotto e aprilo direttamente in Safari.';
  }
  return 'Il link di accesso non è andato a buon fine. Richiedi un nuovo link qui sotto e aprilo direttamente in Safari.';
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve essere usato dentro AuthProvider');
  return ctx;
}
