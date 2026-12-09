'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  getClientServices,
  isClientFirebaseConfigured,
} from '@/lib/firebaseClient';
import { UserProfileDoc } from '@/types/user';

interface WebAuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  isAdmin: boolean;
  loading: boolean;
  configReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string>;
}

const WebAuthContext = createContext<WebAuthContextValue | undefined>(undefined);

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password.';
    case 'auth/user-disabled':
      return 'Your account has been suspended. Please contact your administrator.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    default:
      return 'Unable to sign in right now. Please try again.';
  }
}

export function WebAuthProvider({ children }: { children: React.ReactNode }) {
  const configReady = isClientFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [loading, setLoading] = useState(configReady);
  const [authError, setAuthError] = useState<string | null>(null);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  useEffect(() => {
    const services = getClientServices();
    if (!services) {
      return;
    }

    let unsubProfile: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(services.auth, (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      unsubProfile = onSnapshot(
        doc(services.db, 'users', firebaseUser.uid),
        (snap) => {
          if (!snap.exists()) {
            setProfile({
              uid: firebaseUser.uid,
              name: firebaseUser.displayName || firebaseUser.email || 'User',
              email: firebaseUser.email || '',
            });
            setLoading(false);
            return;
          }
          const data = snap.data() as UserProfileDoc;
          if (data.status === 'suspended') {
            setProfile(null);
            setAuthError(
              'Your account has been suspended. Please contact your administrator.'
            );
            void signOut(services.auth);
            setLoading(false);
            return;
          }
          setProfile(data);
          setLoading(false);
        },
        () => {
          setProfile({
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || firebaseUser.email || 'User',
            email: firebaseUser.email || '',
          });
          setLoading(false);
        }
      );
    });

    return () => {
      if (unsubProfile) unsubProfile();
      unsubAuth();
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const services = getClientServices();
    if (!services) {
      const msg = 'Firebase web configuration is missing in .env.local.';
      setAuthError(msg);
      throw new Error(msg);
    }
    setAuthError(null);
    try {
      await signInWithEmailAndPassword(services.auth, email.trim(), password);
    } catch (err) {
      const msg = mapAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    }
  }, []);

  const logout = useCallback(async () => {
    const services = getClientServices();
    if (!services) return;
    setAuthError(null);
    await signOut(services.auth);
  }, []);

  const getIdToken = useCallback(async (): Promise<string> => {
    const services = getClientServices();
    const current = services?.auth.currentUser;
    if (!current) {
      throw new Error('Please sign in first.');
    }
    return current.getIdToken(true);
  }, []);

  const isAdmin = Boolean(
    user && profile?.isAdmin === true && profile?.status !== 'suspended'
  );

  const value = useMemo<WebAuthContextValue>(
    () => ({
      user,
      profile,
      isAdmin,
      loading,
      configReady,
      authError,
      clearAuthError,
      login,
      logout,
      getIdToken,
    }),
    [
      user,
      profile,
      isAdmin,
      loading,
      configReady,
      authError,
      clearAuthError,
      login,
      logout,
      getIdToken,
    ]
  );

  return <WebAuthContext.Provider value={value}>{children}</WebAuthContext.Provider>;
}

export function useWebAuth(): WebAuthContextValue {
  const ctx = useContext(WebAuthContext);
  if (!ctx) {
    throw new Error('useWebAuth must be used within WebAuthProvider');
  }
  return ctx;
}
