// Sign-in for the fictional demo accounts (Supabase Auth, email + password).
//
// The password is typed by the presenter and sent straight to Supabase Auth. It is never stored
// in code, Git, a VITE_ variable or the built site. Supabase keeps only the session token in
// this browser. Without the env vars (supabase === null) the app stays on local demo data.
import type { Session } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";

export type DemoAccount = {
  id: string;
  email: string;
  role: "patient" | "clinician";
  name: string;
  /** Saved language for clinic messages: "en", "fr" or "ta". */
  preferredLanguage: string;
};

async function loadAccount(session: Session | null): Promise<DemoAccount | null> {
  if (!session || !supabase) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("role, full_name, preferred_language")
    .eq("id", session.user.id)
    .maybeSingle();
  if (error || !data) return null;
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    role: data.role,
    name: data.full_name || session.user.email || "",
    preferredLanguage: data.preferred_language ?? "en",
  };
}

export function useDemoAccount() {
  const [account, setAccount] = useState<DemoAccount | null>(null);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const apply = (session: Session | null) =>
      loadAccount(session).then((next) => {
        if (!alive) return;
        setAccount(next);
        setReady(true);
      });
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    // Supabase advises not to await other Supabase calls inside this callback, so defer.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setTimeout(() => apply(session), 0);
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error("Supabase is not configured");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  }, []);

  const signOut = useCallback(async () => {
    await supabase?.auth.signOut();
  }, []);

  return { available: !!supabase, ready, account, signIn, signOut };
}
