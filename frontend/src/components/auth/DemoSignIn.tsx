// Sign-in panel for the fictional demo accounts. Presentation only: the caller passes the
// sign-in/out functions (see lib/demoAccount.ts) and translated labels.
// The password lives only in this field while typing and is cleared after each attempt.
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Icon } from "../Icon";
import { button, panel } from "../ui";

export type DemoSignInLabels = {
  title: string;
  intro: string;
  email: string;
  password: string;
  signIn: string;
  signingIn: string;
  signOut: string;
  signedIn: string;
  error: string;
};

export function DemoSignIn({
  accountName,
  emailPlaceholder,
  onSignIn,
  onSignOut,
  labels,
  children,
}: {
  /** Signed-in account's display name, or null when signed out. */
  accountName: string | null;
  emailPlaceholder?: string;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignOut: () => void;
  labels: DemoSignInLabels;
  /** Extra notes under the panel (e.g. which data is shown). */
  children?: ReactNode;
}) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setFailed(false);
    try {
      await onSignIn(email, password);
    } catch {
      setFailed(true);
    } finally {
      setPassword("");
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby={`${id}-title`} className={`${panel} p-4 md:p-5`}>
      <h3 id={`${id}-title`} className="font-semibold flex items-center gap-2">
        <Icon name="people" className="text-teal-800" />
        {labels.title}
      </h3>
      {accountName ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm" role="status">
            {labels.signedIn}
          </p>
          <button onClick={onSignOut} className={`${button} border border-slate-300`}>
            {labels.signOut}
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-2">
          <p className="text-sm text-slate-600">{labels.intro}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className="text-sm font-medium">
              {labels.email}
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                placeholder={emailPlaceholder}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block w-full min-h-12 rounded-lg border border-slate-300 px-3 font-normal"
              />
            </label>
            <label className="text-sm font-medium">
              {labels.password}
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 block w-full min-h-12 rounded-lg border border-slate-300 px-3 font-normal"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className={`${button} bg-teal-700 text-white disabled:bg-slate-300`}
            >
              {busy ? labels.signingIn : labels.signIn}
            </button>
          </div>
          {failed && (
            <p role="alert" className="mt-3 text-sm text-rose-700">
              {labels.error}
            </p>
          )}
        </form>
      )}
      {children}
    </section>
  );
}
