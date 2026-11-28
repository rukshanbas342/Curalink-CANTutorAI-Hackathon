// Portal sign-in page: wires the AuthForm to the auth service.
import { useState } from "react";
import { AuthForm, type AuthMode } from "../../components/auth/AuthForm";
import { Icon } from "../../components/Icon";
import type { AppAccount, AppRole, AuthService } from "../../lib/auth";

export function LoginPage({
  service,
  initialPortal = "patient",
  onSignedIn,
  onContinueToDemo,
}: {
  service: AuthService;
  /** Portal to show first; Patient unless opened from the doctor workspace. */
  initialPortal?: AppRole;
  onSignedIn: (account: AppAccount) => void;
  /** Only without Supabase keys, where nobody can sign in: open the local demo instead. */
  onContinueToDemo?: () => void;
}) {
  const [portal, setPortal] = useState<AppRole>(initialPortal);
  const [mode, setMode] = useState<AuthMode>("signin");
  return (
    <main className="min-h-screen bg-gradient-to-b from-[#f0f7f5] to-white px-4 py-8 flex flex-col items-center justify-start sm:justify-center font-sans">
      <AuthForm
        portal={portal}
        onPortalChange={setPortal}
        mode={mode}
        onModeChange={setMode}
        notice={
          service.configured
            ? undefined
            : "Sign-in isn’t connected in this copy (no Supabase keys), so this page is a preview. Add the keys to frontend/.env.local to enable it, or continue to the demo below."
        }
        onSignIn={async (values) => {
          const result = await service.signIn(values);
          if (result.ok) onSignedIn(result.data);
          return result;
        }}
        onRegister={async (values) => {
          const result = await service.register(values);
          if (result.ok && result.data.kind === "signed-in") onSignedIn(result.data.account);
          return result;
        }}
      />
      {onContinueToDemo && (
        <button
          type="button"
          onClick={onContinueToDemo}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium text-teal-800 hover:bg-white cursor-pointer"
        >
          Continue to the demo without signing in
          <Icon name="arrow" className="!w-4 !h-4" />
        </button>
      )}
    </main>
  );
}
