"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ApiError, apiRequest } from "@/lib/api";

export type PortalRole = "citizen" | "admin" | "worker";

export interface PortalUser {
  id: string;
  name: string;
  email: string;
  role: PortalRole;
}

interface LoginResponse {
  token: string;
  user: Omit<PortalUser, "role"> & { role: string };
}

interface AuthSession {
  token: string;
  user: PortalUser;
}

interface MeResponse {
  user: { userId: string; role: PortalRole };
}

type AuthStatus = "checking" | "ready" | "error";
const storageKey = "saaf-karachi.session.v1";

interface AuthContextValue {
  session: AuthSession | null;
  authStatus: AuthStatus;
  authError: string;
  authMessage: string;
  retrySessionCheck: () => void;
  clearAuthMessage: () => void;
  login: (email: string, password: string) => Promise<void>;
  loginAs: (email: string, password: string, role: PortalRole) => Promise<void>;
  logout: (message?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isPortalRole(value: unknown): value is PortalRole {
  return value === "citizen" || value === "admin" || value === "worker";
}

function readStoredSession(value: string | null): AuthSession | null {
  if (!value) return null;
  try {
    const candidate = JSON.parse(value) as Partial<AuthSession>;
    const user = candidate.user;
    if (
      typeof candidate.token !== "string" || !candidate.token ||
      !user || typeof user.id !== "string" || typeof user.name !== "string" ||
      typeof user.email !== "string" || !isPortalRole(user.role)
    ) return null;
    return { token: candidate.token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  const restoreSession = useCallback(async () => {
    setAuthStatus("checking");
    setAuthError("");
    let raw: string | null;
    try {
      raw = window.sessionStorage.getItem(storageKey);
    } catch {
      setSession(null);
      setAuthStatus("ready");
      return;
    }

    if (!raw) {
      setSession(null);
      setAuthStatus("ready");
      return;
    }

    const saved = readStoredSession(raw);
    if (!saved) {
      window.sessionStorage.removeItem(storageKey);
      setSession(null);
      setAuthMessage("Your saved session was invalid. Please sign in again.");
      setAuthStatus("ready");
      return;
    }

    try {
      const result = await apiRequest<MeResponse>("/auth/me", {}, saved.token);
      if (result.user.userId !== saved.user.id || result.user.role !== saved.user.role) {
        window.sessionStorage.removeItem(storageKey);
        setSession(null);
        setAuthMessage("Your account access changed. Please sign in again.");
      } else {
        setSession(saved);
        setAuthMessage("");
      }
      setAuthStatus("ready");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        window.sessionStorage.removeItem(storageKey);
        setSession(null);
        setAuthMessage("Your session is invalid or expired. Please sign in again.");
        setAuthStatus("ready");
        return;
      }
      setSession(null);
      setAuthError("Saaf Karachi could not verify your session because the API is unavailable. Check the server and retry.");
      setAuthStatus("error");
    }
  }, []);

  useEffect(() => { void restoreSession(); }, [restoreSession]);

  const loginAs = useCallback(async (email: string, password: string, role: PortalRole) => {
    setAuthMessage("");
    const result = await apiRequest<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (result.user.role !== role) {
      const message = `This account does not have ${role} access.`;
      setAuthMessage(message);
      throw new Error(message);
    }
    const nextSession: AuthSession = { token: result.token, user: { ...result.user, role } };
    window.sessionStorage.setItem(storageKey, JSON.stringify(nextSession));
    setSession(nextSession);
    setAuthError("");
    setAuthStatus("ready");
  }, []);

  const login = useCallback((email: string, password: string) => loginAs(email, password, "citizen"), [loginAs]);

  const logout = useCallback((message = "") => {
    window.sessionStorage.removeItem(storageKey);
    setSession(null);
    setAuthMessage(message);
    setAuthError("");
    setAuthStatus("ready");
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    session,
    authStatus,
    authError,
    authMessage,
    retrySessionCheck: () => { void restoreSession(); },
    clearAuthMessage: () => setAuthMessage(""),
    login,
    loginAs,
    logout,
  }), [session, authStatus, authError, authMessage, restoreSession, login, loginAs, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
