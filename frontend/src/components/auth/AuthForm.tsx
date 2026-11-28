// Dual-portal authentication card: Patient / Doctor portal, each with Sign in and Create account.
// The selected portal is the expectedRole on sign-in and the requested role on registration,
// so there is no separate role radio group. Submission goes to the callbacks; the server-side
// checks live in lib/auth.ts and the database.
import { useId, useRef, useState, type FormEvent } from "react";
import type {
  AppRole,
  AuthError,
  AuthField,
  AuthResult,
  RegistrationOutcome,
} from "../../lib/auth";
import { CuraLinkLogo } from "../CuraLinkLogo";
import { Icon } from "../Icon";
import { button } from "../ui";

export type AuthMode = "signin" | "register";

const COPY = {
  patient: {
    portal: "Patient",
    portalHint: "My care workspace",
    signInHeading: "Welcome back.",
    signInIntro: "Sign in to see your recovery plan, medicines and appointments.",
    signInButton: "Sign in as patient",
    registerHeading: "Create your CuraLink account.",
    registerIntro: "Keep your discharge plan, medicines and follow-ups in one place.",
    registerButton: "Create patient account",
  },
  doctor: {
    portal: "Doctor",
    portalHint: "Clinician workspace",
    signInHeading: "Welcome, doctor.",
    signInIntro: "Sign in to review patient follow-ups and flagged check-ins.",
    signInButton: "Sign in as doctor",
    registerHeading: "Join CuraLink as a doctor.",
    registerIntro: "Request access to the clinician workspace.",
    registerButton: "Request doctor access",
  },
} as const;

export function AuthForm({
  portal,
  onPortalChange,
  mode,
  onModeChange,
  onSignIn,
  onRegister,
  notice,
}: {
  portal: AppRole;
  onPortalChange: (portal: AppRole) => void;
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  /** Called with the raw form values plus expectedRole = portal. */
  onSignIn: (values: {
    email: string;
    password: string;
    expectedRole: AppRole;
  }) => Promise<AuthResult<unknown>>;
  /** Called with the raw form values plus role = portal. */
  onRegister: (values: {
    fullName: string;
    email: string;
    password: string;
    role: AppRole;
  }) => Promise<AuthResult<RegistrationOutcome>>;
  /** Shown above the form, e.g. when sign-in isn't connected in this environment. */
  notice?: string;
}) {
  const copy = COPY[portal];
  const ids = { name: useId(), email: useId(), password: useId(), error: useId() };
  const [values, setValues] = useState({ fullName: "", email: "", password: "" });
  const [pending, setPending] = useState(false);
  // Lock synchronously: React state alone does not guard submissions before the next render.
  const submitting = useRef(false);
  const [error, setError] = useState<AuthError | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const reset = () => {
    setError(null);
    setSuccess(null);
    setValues((v) => ({ ...v, password: "" }));
  };
  const choosePortal = (next: AppRole) => {
    if (next === portal) return;
    reset();
    onPortalChange(next);
  };
  const chooseMode = (next: AuthMode) => {
    if (next === mode) return;
    reset();
    onModeChange(next);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError(null);
    setSuccess(null);
    try {
      if (mode === "signin") {
        const result = await onSignIn({
          email: values.email,
          password: values.password,
          expectedRole: portal,
        });
        if (!result.ok) setError(result.error);
      } else {
        const result = await onRegister({ ...values, role: portal });
        if (!result.ok) setError(result.error);
        else if (result.data.kind === "pending-approval")
          setSuccess(
            "Request received. Your doctor account is pending until a CuraLink administrator approves it. We’ll let you know by email.",
          );
        else if (result.data.kind === "confirm-email")
          setSuccess(
            result.data.role === "doctor"
              ? "Check your email to confirm your address. After that, your account stays pending until a CuraLink administrator approves it."
              : "Check your email and select the link to confirm your account, then sign in.",
          );
      }
    } catch {
      setError({ code: "unknown", message: "Something went wrong. Please try again." });
    } finally {
      submitting.current = false;
      setPending(false);
      setValues((v) => ({ ...v, password: "" }));
    }
  };

  const invalid = (f: AuthField) => error?.field === f;
  const input =
    "mt-1 block min-h-12 w-full rounded-xl border bg-white px-3 text-base text-slate-900 placeholder:text-slate-400 aria-[invalid=true]:border-red-600";

  return (
    <div className="w-full max-w-md rounded-3xl border border-[#e2e8e4] bg-white p-6 shadow-sm sm:p-8">
      <div className="flex justify-center">
        <CuraLinkLogo />
      </div>

      <div
        role="group"
        aria-label="Choose your portal"
        className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-[#f0f7f5] p-1.5"
      >
        {(["patient", "doctor"] as const).map((role) => (
          <button
            key={role}
            type="button"
            aria-pressed={portal === role}
            onClick={() => choosePortal(role)}
            disabled={pending}
            className={`flex min-h-14 flex-col items-center justify-center rounded-xl px-2 py-2 text-center transition-colors cursor-pointer disabled:cursor-not-allowed ${
              portal === role
                ? "bg-white text-teal-900 shadow-sm ring-2 ring-teal-700"
                : "text-slate-600 hover:bg-white/60"
            }`}
          >
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <Icon name={role === "doctor" ? "people" : "heart"} className="!w-4 !h-4" />
              {COPY[role].portal}
            </span>
            <span className="text-xs mt-0.5">{COPY[role].portalHint}</span>
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-label="Sign in or create account"
        className="mt-4 flex border-b border-slate-200"
      >
        {(
          [
            ["signin", "Sign in"],
            ["register", "Create account"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => chooseMode(id)}
            disabled={pending}
            className={`-mb-px min-h-11 flex-1 border-b-2 text-sm font-medium cursor-pointer disabled:cursor-not-allowed ${
              mode === id
                ? "border-teal-700 text-teal-900"
                : "border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <h1 className="mt-6 text-2xl font-semibold tracking-tight text-[#233b35]">
        {mode === "signin" ? copy.signInHeading : copy.registerHeading}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        {mode === "signin" ? copy.signInIntro : copy.registerIntro}
      </p>

      {portal === "doctor" && mode === "register" && (
        <p className="mt-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950">
          <Icon name="shield" className="mt-0.5 !w-4 !h-4 text-amber-800" />
          New doctor accounts stay pending until a CuraLink administrator verifies and approves
          them. You can sign in once your account is approved.
        </p>
      )}
      {notice && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{notice}</p>}

      {success ? (
        <div
          role="status"
          className="mt-5 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm leading-6 text-teal-950"
        >
          <p>{success}</p>
          <button
            type="button"
            onClick={() => chooseMode("signin")}
            className={`${button} mt-3 border border-teal-300 bg-white`}
          >
            Back to sign in
          </button>
        </div>
      ) : (
        <form
          onSubmit={submit}
          noValidate
          aria-describedby={error ? ids.error : undefined}
          className="mt-5 space-y-4"
        >
          {mode === "register" && (
            <div>
              <label htmlFor={ids.name} className="text-sm font-medium text-slate-800">
                Full name
              </label>
              <input
                id={ids.name}
                name="fullName"
                autoComplete="name"
                required
                maxLength={120}
                value={values.fullName}
                onChange={(e) => setValues({ ...values, fullName: e.target.value })}
                aria-invalid={invalid("fullName")}
                className={`${input} border-slate-300`}
              />
            </div>
          )}
          <div>
            <label htmlFor={ids.email} className="text-sm font-medium text-slate-800">
              Email
            </label>
            <input
              id={ids.email}
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              required
              maxLength={254}
              value={values.email}
              onChange={(e) => setValues({ ...values, email: e.target.value })}
              aria-invalid={invalid("email")}
              className={`${input} border-slate-300`}
            />
          </div>
          <div>
            <label htmlFor={ids.password} className="text-sm font-medium text-slate-800">
              Password
            </label>
            <input
              id={ids.password}
              name="password"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
              minLength={mode === "register" ? 8 : undefined}
              maxLength={72}
              value={values.password}
              onChange={(e) => setValues({ ...values, password: e.target.value })}
              aria-invalid={invalid("password")}
              className={`${input} border-slate-300`}
            />
            {mode === "register" && (
              <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
            )}
          </div>

          {error && (
            <div
              id={ids.error}
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-900"
            >
              <p>{error.message}</p>
              {error.correctPortal && error.correctPortal !== portal && (
                <button
                  type="button"
                  onClick={() => choosePortal(error.correctPortal!)}
                  className="mt-1 min-h-11 font-semibold text-teal-800 underline underline-offset-2 cursor-pointer"
                >
                  Switch to the {COPY[error.correctPortal].portal} portal
                </button>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className={`${button} w-full bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-70 disabled:cursor-wait`}
          >
            {pending && (
              <span
                aria-hidden="true"
                className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin"
              />
            )}
            {pending
              ? mode === "signin"
                ? "Signing in…"
                : "Sending…"
              : mode === "signin"
                ? copy.signInButton
                : copy.registerButton}
          </button>
        </form>
      )}
    </div>
  );
}
