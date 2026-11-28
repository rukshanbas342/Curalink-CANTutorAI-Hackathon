// Creates (or resets) the fictional demo users and demo data in a Supabase project.
// Run on your own machine only. The secret key and demo password come from supabase/.env.seed
// (git-ignored) or the environment, and are never printed or committed.
//
//   cp supabase/seed.env.example supabase/.env.seed   # then fill it in privately
//   cd supabase && npx pnpm@10.34.3 seed:demo
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const envFile = join(dirname(fileURLToPath(import.meta.url)), "..", ".env.seed");
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const key = process.env.SUPABASE_SECRET_KEY || "";
const password = process.env.DEMO_PASSWORD || "";
const domain = process.env.DEMO_EMAIL_DOMAIN || "demo.curalink.test";

const fail = (msg) => {
  console.error(`seed-demo: ${msg}`);
  process.exit(1);
};
if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)) fail("set SUPABASE_URL to https://<project-ref>.supabase.co");
if (!key) fail("set SUPABASE_SECRET_KEY (sb_secret_... or legacy service_role key)");
if (key.startsWith("sb_publishable_")) fail("SUPABASE_SECRET_KEY must be the secret key, not the publishable key");
if (password.length < 12) fail("set DEMO_PASSWORD to at least 12 characters");

const headers = { apikey: key, "Content-Type": "application/json" };
if (key.startsWith("eyJ")) headers.Authorization = `Bearer ${key}`; // legacy JWT keys

async function call(method, path, body) {
  const res = await fetch(`${url}${path}`, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) fail(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const people = [
  { key: "margaret", email: `margaret@${domain}`, full_name: "Margaret Wilson" },
  { key: "chen", email: `sarah.chen@${domain}`, full_name: "Sarah Chen" },
  { key: "second", email: `alex@${domain}`, full_name: "Alex Tremblay" },
];

const existing = await call("GET", "/auth/v1/admin/users?page=1&per_page=1000");
const byEmail = new Map((existing.users || []).map((u) => [u.email, u.id]));
const ids = {};
for (const p of people) {
  let id = byEmail.get(p.email);
  if (id) {
    await call("PUT", `/auth/v1/admin/users/${id}`, { password, user_metadata: { full_name: p.full_name } });
  } else {
    const created = await call("POST", "/auth/v1/admin/users", {
      email: p.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: p.full_name },
    });
    id = created.id;
  }
  ids[p.key] = id;
  console.log(`user ready: ${p.email}`);
}

const result = await call("POST", "/rest/v1/rpc/seed_demo", {
  p_margaret: ids.margaret,
  p_chen: ids.chen,
  p_second_patient: ids.second,
});
console.log("demo data reset:", JSON.stringify(result, null, 2));
console.log("Sign in with the emails above and DEMO_PASSWORD (shared privately, never in Git).");
