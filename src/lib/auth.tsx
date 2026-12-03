import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  signOut: () => Promise<void>;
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
      if (!anonymousData.session) {
        console.error('[Supabase Auth] Accesso anonimo senza sessione restituita.');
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

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, signOut }}>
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

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve essere usato dentro AuthProvider');
  return ctx;
}
