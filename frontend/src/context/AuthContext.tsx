import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/lib/env';

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  isSupabaseReady: boolean;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_FLAG_KEY = 'taskflow_demo_session';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  // Start on the Login page by default until the user signs in or chooses Demo Mode.
  const [demoEntered, setDemoEntered] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DEMO_FLAG_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession) {
        sessionStorage.removeItem(DEMO_FLAG_KEY);
        setDemoEntered(false);
      }
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const isAuthenticated = Boolean(user) || demoEntered;
  const isDemoMode = !isSupabaseConfigured || (!user && demoEntered);

  const signIn = async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local, or click Continue in Demo Mode below.' };
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error?.message ?? null };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env.local, or click Continue in Demo Mode below.' };
    }
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    return { error: error?.message ?? null };
  };

  const signOut = async () => {
    if (supabase && user) {
      await supabase.auth.signOut();
    }
    sessionStorage.removeItem(DEMO_FLAG_KEY);
    setDemoEntered(false);
  };

  const enterDemoMode = () => {
    sessionStorage.setItem(DEMO_FLAG_KEY, 'true');
    setDemoEntered(true);
  };

  const exitDemoMode = () => {
    sessionStorage.removeItem(DEMO_FLAG_KEY);
    setDemoEntered(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAuthenticated,
        isDemoMode,
        isSupabaseReady: isSupabaseConfigured,
        signIn,
        signUp,
        signOut,
        enterDemoMode,
        exitDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
