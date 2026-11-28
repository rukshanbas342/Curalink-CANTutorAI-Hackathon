// Holds the signed-in account. The Patient / Doctor portal sign-in page is the first page:
//
// - Supabase configured (the normal case): nothing else is shown until someone signs in.
// - No Supabase keys: the page is a preview that cannot sign anyone in, with a
//   "Continue to the demo" link so the local demo still works.
// - An account only counts after lib/auth.ts checks the portal, role and account status;
//   Supabase's own SIGNED_IN event is ignored on purpose.
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { createAuthService, type AppAccount, type AppRole, type AuthService } from "../../lib/auth";
import { AuthContext, type AuthContextValue } from "../../lib/authContext";
import { supabase } from "../../lib/supabase";
import { LoginPage } from "./LoginPage";

const DEMO_KEY = "curalink-demo-without-sign-in";

const onLoginPath = () =>
  typeof window !== "undefined" && window.location.pathname.replace(/\/$/, "") === "/login";

export function AuthProvider({
  children,
  service: injected,
}: {
  children: ReactNode;
  service?: AuthService;
}) {
  const service = useMemo(() => injected ?? createAuthService(supabase), [injected]);
  const [ready, setReady] = useState(!service.configured);
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [login, setLogin] = useState<{ portal: AppRole } | null>(null);
  // No-keys copies only: remember "Continue to the demo" for this browser tab session.
  const [demoChosen, setDemoChosen] = useState(() => {
    try {
      return !service.configured && sessionStorage.getItem(DEMO_KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!service.configured) return;
    let active = true;
    service.currentAccount().then(
      (current) => {
        if (!active) return;
        setAccount(current);
        setReady(true);
      },
      () => active && setReady(true),
    );
    const unsubscribe = service.onSignedOut(() => setAccount(null));
    return () => {
      active = false;
      unsubscribe();
    };
  }, [service]);

  const closeLogin = useCallback(() => {
    setLogin(null);
    if (onLoginPath()) window.history.replaceState(null, "", "/");
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: service.configured,
      ready,
      account,
      openLogin: (portal = "patient") => setLogin({ portal }),
      signOut: async () => {
        await service.signOut();
        setAccount(null);
      },
    }),
    [service, ready, account],
  );

  if (!ready)
    return (
      <div role="status" className="flex min-h-screen items-center justify-center bg-white">
        <span
          aria-hidden="true"
          className="h-6 w-6 rounded-full border-2 border-teal-200 border-t-teal-700 animate-spin"
        />
        <span className="sr-only">Loading CuraLink…</span>
      </div>
    );
  const signInFirst = service.configured ? !account : !demoChosen;
  if (signInFirst || login)
    return (
      <LoginPage
        key={login?.portal ?? "patient"}
        service={service}
        initialPortal={login?.portal ?? "patient"}
        onSignedIn={(next) => {
          setAccount(next);
          closeLogin();
        }}
        onContinueToDemo={
          service.configured
            ? undefined
            : () => {
                setDemoChosen(true);
                try {
                  sessionStorage.setItem(DEMO_KEY, "1");
                } catch {
                  /* Private browsing: the choice lasts until reload. */
                }
                closeLogin();
              }
        }
      />
    );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
