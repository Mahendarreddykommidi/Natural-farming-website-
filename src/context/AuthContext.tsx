import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  googleAuthProvider,
} from '../integrations/firebase';
import {
  fetchMyFarmerProfile,
  updateUserProfileDetails,
  upsertUserProfile,
} from '../services/firestoreService';
import type { Farmer, UserProfile } from '../types';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  farmerProfile: Farmer | null;
  loading: boolean;
  isAdmin: boolean;
  isFarmer: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (fullName: string, email: string, password: string, phone?: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  changeUserPassword: (newPassword: string) => Promise<void>;
  updatePersonalDetails: (fullName: string, phone: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<Farmer | null>(null);
  const [loading, setLoading] = useState(true);

  const syncUserState = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setFarmerProfile(null);
      setLoading(false);
      return;
    }

    const isAdminEmail =
      (user.email || '').toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

    try {
      const synced = await upsertUserProfile({
        uid: user.uid,
        fullName: user.displayName || user.email?.split('@')[0] || 'Customer',
        email: user.email || '',
        phone: user.phoneNumber || '',
        role: isAdminEmail ? 'admin' : 'customer',
      });
      setProfile(synced);
    } catch {
      setProfile({
        uid: user.uid,
        fullName: user.displayName || 'Customer',
        email: user.email || '',
        role: isAdminEmail ? 'admin' : 'customer',
      });
    }

    try {
      const fProfile = await fetchMyFarmerProfile(user.uid);
      setFarmerProfile(fProfile);
    } catch {
      setFarmerProfile(null);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      syncUserState(user);
    });
    return () => unsub();
  }, [syncUserState]);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleAuthProvider);
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const registerWithEmail = async (
    fullName: string,
    email: string,
    password: string,
    phone?: string
  ) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: fullName });
    try {
      await sendEmailVerification(cred.user);
    } catch {
      // Verification email optional if console SMTP isn't configured
    }
    await upsertUserProfile({
      uid: cred.user.uid,
      fullName,
      email,
      phone: phone || '',
      role: 'customer',
    });
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const changeUserPassword = async (newPassword: string) => {
    if (!auth.currentUser) throw new Error('You must be signed in to change your password.');
    await updatePassword(auth.currentUser, newPassword);
  };

  const updatePersonalDetails = async (fullName: string, phone: string) => {
    if (!firebaseUser) throw new Error('Not signed in');
    await updateUserProfileDetails(firebaseUser.uid, fullName, phone);
    setProfile((prev) => (prev ? { ...prev, fullName, phone } : prev));
  };

  const refreshProfile = async () => {
    await syncUserState(auth.currentUser);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const isAdmin =
    Boolean(firebaseUser?.emailVerified) &&
    (profile?.role === 'admin' ||
      (firebaseUser?.email || '').toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase());

  const isFarmer = profile?.role === 'farmer' || Boolean(farmerProfile);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        farmerProfile,
        loading,
        isAdmin,
        isFarmer,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendPasswordReset,
        changeUserPassword,
        updatePersonalDetails,
        refreshProfile,
        logout,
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
