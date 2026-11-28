// The signed-in demo account, in the shape the appointment features use.
//
// Sign-in now goes through the Patient / Doctor portal page (features/auth), which checks the
// stored role and account status before an account appears here. The password is typed by the
// presenter and sent straight to Supabase Auth; it is never stored in code, Git, a VITE_
// variable or the built site. Without the env vars the app stays on local demo data.
import { useMemo } from "react";
import type { AppRole } from "./auth";
import { useAuth } from "./authContext";

export type DemoAccount = {
  id: string;
  email: string;
  /** Database role (public.user_role). */
  role: "patient" | "clinician";
  name: string;
  /** Saved language for clinic messages: "en", "fr" or "ta". */
  preferredLanguage: string;
};

export function useDemoAccount() {
  const auth = useAuth();
  const a = auth.account;
  const account = useMemo<DemoAccount | null>(
    () =>
      a && {
        id: a.id,
        email: a.email,
        role: a.role === "doctor" ? "clinician" : "patient",
        name: a.fullName || a.email,
        preferredLanguage: a.preferredLanguage,
      },
    [a],
  );
  return {
    available: auth.configured,
    ready: auth.ready,
    account,
    /** Open the portal sign-in page. */
    openSignIn: (portal: AppRole = "patient") => auth.openLogin(portal),
    signOut: auth.signOut,
  };
}
