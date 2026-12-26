"use client";

import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { FirebaseError } from "firebase/app";
import { auth } from "@/lib/firebase";

// Admin access = a Firebase Auth user with the custom claim `admin: true`
// (granted by Seismic_App/tools/admin_bootstrap, `npm run bootstrap`).
// The database rules check the same claim, so this is not just a UI gate.

export class AdminAuthError extends Error {}

// Short usernames for the login page, as on the node's own admin page. Each one
// stands for a Firebase account. NEVER put a password here: this code is public,
// and Firebase checks the password.
const USERNAMES: Record<string, string> = {
  sim: "admin@seismic.app",
};

/** "SIM" (any case) or a full email address → the Firebase email, else null. */
function toEmail(login: string): string | null {
  const name = login.trim();
  return name.includes("@") ? name : (USERNAMES[name.toLowerCase()] ?? null);
}

const WRONG_LOGIN = "Wrong username or password.";

async function isAdmin(user: User, forceRefresh = false): Promise<boolean> {
  const token = await user.getIdTokenResult(forceRefresh);
  return token.claims.admin === true;
}

function describeSignInError(error: unknown): string {
  if (error instanceof AdminAuthError) return error.message;
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/invalid-email":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return WRONG_LOGIN;
      case "auth/user-disabled":
        return "This account has been disabled.";
      case "auth/too-many-requests":
        return "Too many attempts. Wait a few minutes and try again.";
      case "auth/network-request-failed":
        return "No connection to Firebase. Check the internet connection.";
    }
  }
  return "Sign-in failed. Try again.";
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    if (!auth) {
      setIsAuthLoading(false);
      return;
    }
    const firebaseAuth = auth;
    return onAuthStateChanged(firebaseAuth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setIsAuthLoading(false);
        return;
      }
      try {
        if (await isAdmin(nextUser)) {
          setUser(nextUser);
        } else {
          setUser(null);
          await signOut(firebaseAuth);
        }
      } catch {
        setUser(null);
      } finally {
        setIsAuthLoading(false);
      }
    });
  }, []);

  return {
    user,
    isAuthLoading,
    /** `login`: a username from USERNAMES, or an admin's email. */
    signIn: async (login: string, password: string) => {
      if (!auth) {
        throw new AdminAuthError("Firebase is not configured for this site.");
      }
      const email = toEmail(login);
      if (!email) throw new AdminAuthError(WRONG_LOGIN);
      try {
        const credential = await signInWithEmailAndPassword(
          auth,
          email,
          password,
        );
        if (!(await isAdmin(credential.user, true))) {
          await signOut(auth);
          throw new AdminAuthError("This account is not an administrator.");
        }
        setUser(credential.user);
        return credential.user;
      } catch (error) {
        throw new AdminAuthError(describeSignInError(error));
      }
    },
    logOut: async () => {
      if (auth) await signOut(auth);
      setUser(null);
    },
  };
}
