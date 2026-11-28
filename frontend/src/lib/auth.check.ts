// Role-enforcement checks for lib/auth.ts against a fake Supabase client. Run from frontend/: node src/lib/auth.check.ts
import { createAuthService } from "./auth.ts";
type Profile = { id: string; full_name: string; role: string; account_status: string };
function fake(
  profiles: Record<string, Profile>,
  opts: { signInError?: any; signUpError?: any; signUpSession?: boolean } = {},
) {
  const log: any[] = [];
  let session: any = null;
  const client: any = {
    auth: {
      async signInWithPassword(c: any) {
        log.push(["signIn", c]);
        if (opts.signInError) return { data: {}, error: opts.signInError };
        const id = c.email.split("@")[0];
        session = { user: { id, email: c.email } };
        return { data: { user: session.user, session }, error: null };
      },
      async signUp(c: any) {
        log.push(["signUp", c]);
        if (opts.signUpError) return { data: {}, error: opts.signUpError };
        const id = c.email.split("@")[0];
        const doctor = c.options.data.requested_portal === "doctor";
        profiles[id] = {
          id,
          full_name: c.options.data.full_name,
          role: doctor ? "clinician" : "patient",
          account_status: doctor ? "pending" : "active",
        };
        session = opts.signUpSession === false ? null : { user: { id, email: c.email } };
        return { data: { user: { id, email: c.email }, session }, error: null };
      },
      async signOut(o: any) {
        log.push(["signOut", o]);
        session = null;
        return { error: null };
      },
      async getSession() {
        return { data: { session } };
      },
      onAuthStateChange() {
        return { data: { subscription: { unsubscribe() {} } } };
      },
    },
    from(t: string) {
      return {
        select() {
          return {
            eq(_k: string, id: string) {
              return {
                async maybeSingle() {
                  return { data: profiles[id] ?? null, error: null };
                },
              };
            },
          };
        },
      };
    },
  };
  return {
    client,
    log,
    get session() {
      return session;
    },
  };
}
const P = () => ({
  pat: { id: "pat", full_name: "Pat Patient", role: "patient", account_status: "active" },
  doc: { id: "doc", full_name: "Dana Doctor", role: "clinician", account_status: "active" },
  pend: { id: "pend", full_name: "Pending Doc", role: "clinician", account_status: "pending" },
  susp: { id: "susp", full_name: "Sus", role: "patient", account_status: "suspended" },
});
let fails = 0;
const t = (name: string, ok: boolean, extra = "") => {
  if (!ok) fails++;
  console.log(ok ? "PASS" : "FAIL", name, extra);
};
const revoked = (f: any) =>
  f.log.some((l: any) => l[0] === "signOut" && l[1]?.scope === "local") && f.session === null;

let f = fake(P());
let r: any = await createAuthService(f.client).signIn({
  email: "pat@x.io",
  password: "pw",
  expectedRole: "patient",
});
t("patient → patient portal signs in", r.ok && r.data.role === "patient" && f.session !== null);
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: "pat@x.io",
  password: "pw",
  expectedRole: "doctor",
});
t(
  "patient → doctor portal rejected + session revoked",
  !r.ok && r.error.code === "wrong-portal" && r.error.correctPortal === "patient" && revoked(f),
  r.error?.message,
);
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: "doc@x.io",
  password: "pw",
  expectedRole: "patient",
});
t(
  "doctor → patient portal rejected + session revoked",
  !r.ok && r.error.code === "wrong-portal" && r.error.correctPortal === "doctor" && revoked(f),
);
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: "doc@x.io",
  password: "pw",
  expectedRole: "doctor",
});
t("approved doctor → doctor portal signs in", r.ok && r.data.role === "doctor");
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: "pend@x.io",
  password: "pw",
  expectedRole: "doctor",
});
t("pending doctor blocked + revoked", !r.ok && r.error.code === "pending-approval" && revoked(f));
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: "susp@x.io",
  password: "pw",
  expectedRole: "patient",
});
t(
  "suspended account blocked + revoked",
  !r.ok && r.error.code === "account-inactive" && revoked(f),
);
f = fake({});
r = await createAuthService(f.client).signIn({
  email: "ghost@x.io",
  password: "pw",
  expectedRole: "patient",
});
t("missing profile blocked + revoked", !r.ok && r.error.code === "profile-missing" && revoked(f));
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: "doc@x.io",
  password: "pw",
  expectedRole: "admin",
});
t(
  "expectedRole 'admin' rejected before auth call",
  !r.ok && r.error.code === "invalid-input" && f.log.length === 0,
);
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: "not-an-email",
  password: "pw",
  expectedRole: "patient",
});
t("bad email rejected before auth call", !r.ok && r.error.field === "email" && f.log.length === 0);
f = fake(P(), {
  signInError: {
    code: "invalid_credentials",
    status: 400,
    message: "Invalid login credentials RAW",
  },
});
r = await createAuthService(f.client).signIn({
  email: "pat@x.io",
  password: "bad",
  expectedRole: "patient",
});
t(
  "wrong password → safe message (no raw server text)",
  !r.ok && r.error.code === "invalid-credentials" && !r.error.message.includes("RAW"),
);
f = fake(P());
r = await createAuthService(f.client).signIn({
  email: " PAT@X.IO ",
  password: "pw",
  expectedRole: "patient",
  role: "doctor",
  status: "active",
  isAdmin: true,
});
t(
  "extra fields ignored, email normalised",
  r.ok && JSON.stringify(f.log[0][1]) === JSON.stringify({ email: "pat@x.io", password: "pw" }),
);

f = fake({});
r = await createAuthService(f.client).register({
  fullName: " Dr  New ",
  email: "newdoc@x.io",
  password: "longenough",
  role: "doctor",
  status: "active",
});
const meta = f.log[0][1].options.data;
t(
  "doctor registration → pending, session revoked",
  r.ok && r.data.kind === "pending-approval" && revoked(f),
);
t(
  "registration sends only allowlisted metadata",
  JSON.stringify(meta) === JSON.stringify({ full_name: "Dr New", requested_portal: "doctor" }),
  JSON.stringify(meta),
);
f = fake({});
r = await createAuthService(f.client).register({
  fullName: "New Pat",
  email: "newpat@x.io",
  password: "longenough",
  role: "patient",
});
t(
  "patient registration → active + signed in",
  r.ok && r.data.kind === "signed-in" && r.data.account.status === "active",
);
f = fake({}, { signUpSession: false });
r = await createAuthService(f.client).register({
  fullName: "A",
  email: "conf@x.io",
  password: "longenough",
  role: "doctor",
});
t(
  "email confirmation required → confirm-email",
  r.ok && r.data.kind === "confirm-email" && r.data.role === "doctor",
);
f = fake({});
r = await createAuthService(f.client).register({
  fullName: "A",
  email: "x@x.io",
  password: "short",
  role: "patient",
});
t("short password rejected", !r.ok && r.error.field === "password" && f.log.length === 0);
f = fake({});
r = await createAuthService(f.client).register({
  fullName: "A",
  email: "x@x.io",
  password: "longenough",
  role: "admin",
});
t(
  "registration role 'admin' rejected",
  !r.ok && r.error.code === "invalid-input" && f.log.length === 0,
);
r = await createAuthService(null).signIn({
  email: "a@b.co",
  password: "pw",
  expectedRole: "patient",
});
t("no Supabase → not-configured", !r.ok && r.error.code === "not-configured");

f = fake(P());
const svc = createAuthService(f.client);
await svc.signIn({ email: "pend@x.io", password: "pw", expectedRole: "doctor" });
t("reload after rejected login has no session", (await svc.currentAccount()) === null);
// Email quota errors must not blame the user or encourage immediate retries.
for (const [serverError, expectedCode] of [
  [{ code: "over_email_send_rate_limit", status: 429 }, "email-rate-limited"],
  [{ code: "over_request_rate_limit", status: 429 }, "rate-limited"],
  [{ status: 429 }, "rate-limited"],
] as const) {
  f = fake({}, { signUpError: { ...serverError, message: "RAW" } });
  r = await createAuthService(f.client).register({
    fullName: "Test Patient",
    email: "test@example.com",
    password: "longenough",
    role: "patient",
  });
  t(
    `registration ${"code" in serverError ? serverError.code : "HTTP 429"} → ${expectedCode}`,
    !r.ok && r.error.code === expectedCode && !r.error.message.includes("RAW"),
  );
  t("failed registration is sent once without automatic retries", f.log.length === 1);
  if (expectedCode === "email-rate-limited")
    t(
      "email quota message explains delivery limit",
      r.error.message.includes("email sending limit") &&
        !r.error.message.includes("Too many attempts"),
    );
}
console.log(fails ? `${fails} failed` : "all passed");
if (fails) process.exitCode = 1;
