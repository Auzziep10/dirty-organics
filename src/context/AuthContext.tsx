import React, { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, COLLECTIONS, db } from "../lib/firebase";
import { CustomerProfile } from "../types/store";

interface AuthContextValue {
  user: User | null;
  profile: CustomerProfile | null;
  isAdmin: boolean;
  loading: boolean;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateCustomerProfile: (patch: Partial<CustomerProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const hydrateUser = async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    setUser(firebaseUser);

    // 1. Check InkTheory Team Dashboard Admin role in shared `users/{uid}`
    let adminFlag = false;
    try {
      const teamSnap = await getDoc(doc(db, "users", firebaseUser.uid));
      if (teamSnap.exists() && teamSnap.data()?.role === "Admin") {
        adminFlag = true;
      }
    } catch {
      adminFlag = false;
    }
    setIsAdmin(adminFlag);

    // 2. Load or create customer profile in `dirty_organics_users/{uid}`
    try {
      const profRef = doc(db, COLLECTIONS.users, firebaseUser.uid);
      const profSnap = await getDoc(profRef);
      if (profSnap.exists()) {
        setProfile(profSnap.data() as CustomerProfile);
      } else {
        const fresh: CustomerProfile = {
          uid: firebaseUser.uid,
          email: firebaseUser.email || "",
          name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Member",
          handle: "",
          city: "",
          iosWaitlist: false,
          role: "customer",
          createdAt: new Date().toISOString(),
        };
        try {
          await setDoc(profRef, fresh, { merge: true });
        } catch {
          // Graceful fallback if rules aren't published yet
        }
        setProfile(fresh);
      }
    } catch {
      setProfile({
        uid: firebaseUser.uid,
        email: firebaseUser.email || "",
        name: firebaseUser.displayName || firebaseUser.email?.split("@")[0] || "Member",
        role: "customer",
        createdAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      hydrateUser(u);
    });
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
    setAuthModalOpen(false);
  };

  const signInWithEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
    setAuthModalOpen(false);
  };

  const signUpWithEmail = async (name: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    const fresh: CustomerProfile = {
      uid: cred.user.uid,
      email: email.trim(),
      name: name.trim() || email.split("@")[0],
      handle: "",
      city: "",
      iosWaitlist: false,
      role: "customer",
      createdAt: new Date().toISOString(),
    };
    try {
      await setDoc(doc(db, COLLECTIONS.users, cred.user.uid), fresh, { merge: true });
    } catch {
      // ignore if rules pending
    }
    setProfile(fresh);
    setAuthModalOpen(false);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const updateCustomerProfile = async (patch: Partial<CustomerProfile>) => {
    if (!user) return;
    const next: CustomerProfile = {
      ...(profile ?? {
        uid: user.uid,
        email: user.email || "",
        name: user.displayName || "Member",
        role: "customer",
        createdAt: new Date().toISOString(),
      }),
      ...patch,
      role: "customer",
    };
    setProfile(next);
    await setDoc(doc(db, COLLECTIONS.users, user.uid), next, { merge: true });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        loading,
        authModalOpen,
        openAuthModal: () => setAuthModalOpen(true),
        closeAuthModal: () => setAuthModalOpen(false),
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resetPassword,
        signOut,
        updateCustomerProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
