
"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  onIdTokenChanged,
  signOut,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

const AuthContext = createContext(null);

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [backendUser, setBackendUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    const unsubscribe = onIdTokenChanged(
      auth,
      async (firebaseUser) => {
        if (!active) return;

        setError(null);
        setBackendUser(null);
        setUser(firebaseUser);

        if (!firebaseUser) {
          setLoading(false);
          return;
        }

        try {
          if (!API_BASE_URL) {
            throw new Error(
              "Backend API URL is not configured."
            );
          }

          const idToken = await firebaseUser.getIdToken();

          const response = await fetch(
            `${API_BASE_URL}/api/v1/auth/me`,
            {
              headers: {
                Authorization: `Bearer ${idToken}`,
              },
              cache: "no-store",
            }
          );

          if (response.status === 401 ||
              response.status === 403) {
            const data = await response.json().catch(() => ({}));

            await signOut(auth);

            if (!active) return;

            setUser(null);
            setBackendUser(null);
            setError(
              data.detail || "Your account could not be authenticated."
            );

            return;
          }

          if (!response.ok) {
            throw new Error(
              "The backend is temporarily unavailable. Please try again."
            );
          }

          const data = await response.json();

          if (!active) return;

          setBackendUser(data.user || null);
        } catch (err) {
          if (!active) return;

          setBackendUser(null);
          setError(
            err.message || "Could not connect to the backend."
          );
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function logout() {
    await signOut(auth);
    setUser(null);
    setBackendUser(null);
    setError(null);
  }

  const value = {
    user,
    backendUser,
    loading,
    error,
    logout,
    isAuthenticated: Boolean(user && backendUser),
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}