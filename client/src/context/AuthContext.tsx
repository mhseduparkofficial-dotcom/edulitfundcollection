import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { api } from '../api/client';
import { supabase, supabaseConfigError } from '../lib/supabase';
import type { AdminUser } from '../types';

interface AuthContextValue {
  loading: boolean;
  needsSetup: boolean;
  user: AdminUser | null;
  refreshAuth: () => Promise<void>;
  setUser: (user: AdminUser | null) => void;
  setNeedsSetup: (val: boolean) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);

  const refreshAuth = useCallback(async () => {
    if (supabaseConfigError) {
      setLoading(false);
      return;
    }
    try {
      const status = await api.authStatus();
      setNeedsSetup(status.needsSetup);
      setUser(status.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    if (supabaseConfigError) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      refreshAuth();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [refreshAuth]);

  const logout = useCallback(async () => {
    await api.logout();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        loading,
        needsSetup,
        user,
        refreshAuth,
        setUser,
        setNeedsSetup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
