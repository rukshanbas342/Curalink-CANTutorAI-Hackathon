// The signed-in CuraLink account, shared across the app (provided by features/auth/AuthProvider).
// An account appears here only after lib/auth.ts has checked the portal, role and account status.
import { createContext, useContext } from "react";
import type { AppAccount, AppRole } from "./auth";

export type AuthContextValue = {
  /** Supabase is configured, so real sign-in is available. */
  configured: boolean;
  /** The initial session check has finished. */
  ready: boolean;
  account: AppAccount | null;
  /** Show the Patient / Doctor portal sign-in page. */
  openLogin: (portal?: AppRole) => void;
  signOut: () => Promise<void>;
};

const fallback: AuthContextValue = {
  configured: false,
  ready: true,
  account: null,
  openLogin: () => {},
  signOut: async () => {},
};

export const AuthContext = createContext<AuthContextValue>(fallback);

export const useAuth = () => useContext(AuthContext);
