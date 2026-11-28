// CuraLink app authentication on top of Supabase Auth.
//
// - Passwords and sessions are handled entirely by Supabase Auth.
// - Role and account status come from public.profiles (role, account_status), which only the
//   server can change. The database calls doctors "clinician"; the UI says "doctor".
//   See supabase/migrations/20261129000000_account_status.sql.
// - Signing in through a portal checks the stored role against the portal's expectedRole.
//   On a mismatch, a pending doctor, or an inactive account, the new session is revoked
//   (signOut with scope "local" revokes it on the server and clears it from the browser).
// - Every submitted field is allowlisted and validated here before reaching Supabase.
//
// No runtime imports, so this module can be tested with a fake client.
import type { SupabaseClient } from "@supabase/supabase-js";

export const APP_ROLES = ["patient", "doctor"] as const;
export type AppRole = (typeof APP_ROLES)[number];
export type AccountStatus = "active" | "pending" | "suspended";

export type AppAccount = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  status: AccountStatus;
  /** Saved language for clinic messages ("en", "fr" or "ta"). */
  preferredLanguage: string;
};

export type AuthErrorCode =
  | "invalid-input"
  | "invalid-credentials"
  | "email-unconfirmed"
  | "wrong-portal"
  | "pending-approval"
  | "account-inactive"
  | "profile-missing"
  | "email-in-use"
  | "weak-password"
  | "rate-limited"
  | "email-rate-limited"
  | "not-configured"
  | "unknown";

export type AuthField = "fullName" | "email" | "password";

/** Structured, display-safe error. Never contains raw server messages. */
export type AuthError = {
  code: AuthErrorCode;
  message: string;
  field?: AuthField;
  /** For wrong-portal: the portal this account belongs to. */
  correctPortal?: AppRole;
};

export type AuthResult<T> = { ok: true; data: T } | { ok: false; error: AuthError };

export type RegistrationOutcome =
  | { kind: "signed-in"; account: AppAccount }
  | { kind: "pending-approval" }
  | { kind: "confirm-email"; role: AppRole };

export const isAppRole = (value: unknown): value is AppRole =>
  typeof value === "string" && (APP_ROLES as readonly string[]).includes(value);

const STATUSES: readonly string[] = ["active", "pending", "suspended"];
/** Database role (public.user_role) → portal. */
const ROLE_FROM_DB: Record<string, AppRole> = { patient: "patient", clinician: "doctor" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const portalName = (role: AppRole) => (role === "doctor" ? "Doctor" : "Patient");

const fail = (
  code: AuthErrorCode,
  message: string,
  extra: Partial<AuthError> = {},
): { ok: false; error: AuthError } => ({
  ok: false,
  error: { code, message, ...extra },
});

/** Read only the allowlisted keys from untrusted input. */
const field = (input: unknown, key: string): unknown =>
  input && typeof input === "object" && Object.prototype.hasOwnProperty.call(input, key)
    ? (input as Record<string, unknown>)[key]
    : undefined;

function parseEmail(value: unknown): AuthResult<string> {
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL.test(email))
    return fail("invalid-input", "Enter a valid email address.", { field: "email" });
  return { ok: true, data: email };
}

export type SignInInput = { email: string; password: string; expectedRole: AppRole };

export function parseSignIn(input: unknown): AuthResult<SignInInput> {
  const expectedRole = field(input, "expectedRole");
  if (!isAppRole(expectedRole))
    return fail("invalid-input", "Choose the Patient or Doctor portal.");
  const email = parseEmail(field(input, "email"));
  if (!email.ok) return email;
  const password = field(input, "password");
  if (typeof password !== "string" || !password || password.length > 72)
    return fail("invalid-input", "Enter your password.", { field: "password" });
  return { ok: true, data: { email: email.data, password, expectedRole } };
}

export type RegistrationInput = {
  fullName: string;
  email: string;
  password: string;
  role: AppRole;
};

export function parseRegistration(input: unknown): AuthResult<RegistrationInput> {
  const role = field(input, "role");
  if (!isAppRole(role)) return fail("invalid-input", "Choose the Patient or Doctor portal.");
  const rawName = field(input, "fullName");
  const fullName = typeof rawName === "string" ? rawName.trim().replace(/\s+/g, " ") : "";
  if (!fullName || fullName.length > 120)
    return fail("invalid-input", "Enter your full name.", { field: "fullName" });
  const email = parseEmail(field(input, "email"));
  if (!email.ok) return email;
  const password = field(input, "password");
  if (typeof password !== "string" || password.length < 8 || password.length > 72)
    return fail("invalid-input", "Use a password between 8 and 72 characters.", {
      field: "password",
    });
  return { ok: true, data: { fullName, email: email.data, password, role } };
}

/** Map Supabase Auth errors to safe messages (codes per supabase-js AuthError.code). */
function mapAuthError(error: { code?: string; status?: number }): { ok: false; error: AuthError } {
  switch (error.code) {
    case "invalid_credentials":
      return fail("invalid-credentials", "That email and password don’t match an account.");
    case "email_not_confirmed":
      return fail(
        "email-unconfirmed",
        "Confirm your email address first, using the link we sent you.",
      );
    case "user_already_exists":
    case "email_exists":
      return fail("email-in-use", "An account with this email already exists. Try signing in.", {
        field: "email",
      });
    case "weak_password":
      return fail("weak-password", "Choose a stronger password.", { field: "password" });
    case "over_email_send_rate_limit":
      return fail(
        "email-rate-limited",
        "We can’t send a confirmation email right now because the email sending limit has been reached. If you already received a confirmation email, check your inbox and spam folder. Otherwise, please try again later.",
      );
    case "over_request_rate_limit":
      return fail("rate-limited", "Too many requests. Please wait a few minutes and try again.");
    default:
      return error.status === 429
        ? fail("rate-limited", "Too many requests. Please wait a few minutes and try again.")
        : fail("unknown", "Something went wrong. Please try again.");
  }
}

const NOT_CONFIGURED = fail("not-configured", "Sign-in isn’t connected in this environment yet.");

export function createAuthService(client: SupabaseClient | null) {
  /** Revoke the current session on the server and clear it from the browser. */
  const revoke = async () => {
    try {
      await client?.auth.signOut({ scope: "local" });
    } catch {
      /* Local session is cleared even if the network call fails. */
    }
  };

  async function loadAccount(userId: string, email: string): Promise<AppAccount | null> {
    if (!client) return null;
    const { data, error } = await client
      .from("profiles")
      .select("id, full_name, role, account_status, preferred_language")
      .eq("id", userId)
      .maybeSingle();
    const role = data ? ROLE_FROM_DB[data.role] : undefined;
    if (error || !data || !role || !STATUSES.includes(data.account_status)) return null;
    return {
      id: data.id,
      email,
      fullName: typeof data.full_name === "string" ? data.full_name : "",
      role,
      status: data.account_status as AccountStatus,
      preferredLanguage:
        typeof data.preferred_language === "string" ? data.preferred_language : "en",
    };
  }

  /** Allow only active accounts through; revoke the session otherwise. */
  async function admit(
    account: AppAccount | null,
    expectedRole?: AppRole,
  ): Promise<AuthResult<AppAccount>> {
    if (!account) {
      await revoke();
      return fail(
        "profile-missing",
        "We couldn’t load your account. Please contact CuraLink support.",
      );
    }
    if (expectedRole && account.role !== expectedRole) {
      await revoke();
      return fail(
        "wrong-portal",
        `This account uses the ${portalName(account.role)} portal. Switch to ${portalName(account.role)} and sign in there.`,
        { correctPortal: account.role },
      );
    }
    if (account.status === "pending") {
      await revoke();
      return fail(
        "pending-approval",
        "Your doctor account is waiting for approval by a CuraLink administrator.",
      );
    }
    if (account.status !== "active") {
      await revoke();
      return fail(
        "account-inactive",
        "This account isn’t active. Please contact CuraLink support.",
      );
    }
    return { ok: true, data: account };
  }

  return {
    configured: !!client,

    async signIn(input: unknown): Promise<AuthResult<AppAccount>> {
      const parsed = parseSignIn(input);
      if (!parsed.ok) return parsed;
      if (!client) return NOT_CONFIGURED;
      const { email, password, expectedRole } = parsed.data;
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.user) return mapAuthError(error ?? {});
      return admit(await loadAccount(data.user.id, data.user.email ?? email), expectedRole);
    },

    async register(input: unknown): Promise<AuthResult<RegistrationOutcome>> {
      const parsed = parseRegistration(input);
      if (!parsed.ok) return parsed;
      if (!client) return NOT_CONFIGURED;
      const { fullName, email, password, role } = parsed.data;
      const { data, error } = await client.auth.signUp({
        email,
        password,
        // Only a request: the database turns "doctor" into a PENDING clinician and ignores anything else.
        options: {
          data: { full_name: fullName, requested_portal: role },
          // Send the confirmation link back to the site the person signed up on (live, preview or
          // local dev). Supabase only honours URLs on its Redirect URLs allow list; otherwise it
          // falls back to the project's Site URL (https://curalink.runs-on.dev).
          emailRedirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
        },
      });
      if (error) return mapAuthError(error);
      if (!data.session || !data.user) return { ok: true, data: { kind: "confirm-email", role } };
      const account = await loadAccount(data.user.id, data.user.email ?? email);
      if (account?.role === "doctor" && account.status === "pending") {
        await revoke();
        return { ok: true, data: { kind: "pending-approval" } };
      }
      const admitted = await admit(account, role);
      return admitted.ok
        ? { ok: true, data: { kind: "signed-in", account: admitted.data } }
        : admitted;
    },

    /** The signed-in, active account for an existing session (e.g. after a reload). */
    async currentAccount(): Promise<AppAccount | null> {
      if (!client) return null;
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      if (!user) return null;
      const admitted = await admit(await loadAccount(user.id, user.email ?? ""));
      return admitted.ok ? admitted.data : null;
    },

    signOut: revoke,

    /** Notify when the session ends elsewhere (sign-out in another tab, expiry). */
    onSignedOut(callback: () => void) {
      if (!client) return () => {};
      const { data } = client.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") callback();
      });
      return () => data.subscription.unsubscribe();
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
