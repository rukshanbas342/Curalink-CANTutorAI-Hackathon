// Applies supabase/migrations to a throwaway local Postgres and checks access rules and the
// booking operations as different users. No hosted project or credentials are used.
//
//   cd supabase && npx pnpm@10.34.3 install && npx pnpm@10.34.3 test
//
// Users act through Postgres roles plus request.jwt.claims, the same way Supabase does.
import EmbeddedPostgres from "embedded-postgres";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, "..", "migrations");
const dataDir = mkdtempSync(join(tmpdir(), "curalink-pg-"));
const port = 54000 + Math.floor(Math.random() * 900);
const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "local-test-only",
  port,
  persistent: false,
  onLog: () => {},
  onError: () => {},
});

let passed = 0;
const failures = [];
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`  PASS  ${name}`);
  } catch (e) {
    failures.push(name);
    console.log(`  FAIL  ${name}\n        ${e.message}`);
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
async function expectError(promise, code) {
  try {
    await promise;
  } catch (e) {
    const got = e.message;
    if (code instanceof RegExp ? code.test(got) : got === code) return e;
    throw new Error(`expected error ${code}, got "${got}"`);
  }
  throw new Error(`expected error ${code}, but the call succeeded`);
}

// Run one statement inside its own transaction as a given user.
async function as(client, who, sql, params = []) {
  await client.query("begin");
  try {
    if (who === "service") {
      await client.query("set local role service_role");
    } else if (who === "anon") {
      await client.query("set local role anon");
      await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ role: "anon" })]);
    } else {
      await client.query("set local role authenticated");
      await client.query("select set_config('request.jwt.claims', $1, true)", [
        JSON.stringify({ sub: who, role: "authenticated" }),
      ]);
    }
    const r = await client.query(sql, params);
    await client.query("commit");
    return r;
  } catch (e) {
    await client.query("rollback");
    throw e;
  }
}
const rpc = async (client, who, fn, args) => {
  const names = Object.keys(args);
  const sql = `select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) as r`;
  return (await as(client, who, sql, Object.values(args))).rows[0].r;
};

try {
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("curalink_test");
  const connect = async () => {
    const c = pg.getPgClient("curalink_test");
    await c.connect();
    return c;
  };
  const db = await connect();
  const db2 = await connect();

  console.log("Migrations");
  await db.query(readFileSync(join(here, "supabase-stubs.sql"), "utf8"));
  const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort();
  for (const f of files) {
    await test(`applies ${f}`, () => db.query(readFileSync(join(migrationsDir, f), "utf8")));
  }
  if (failures.length) throw new Error("migrations failed; skipping behaviour tests");

  // Fictional users. Signing up always creates a patient profile.
  const users = {};
  for (const [key, email, name] of [
    ["margaret", "margaret@demo.curalink.test", "Margaret"],
    ["chen", "sarah.chen@demo.curalink.test", "Sarah"],
    ["alex", "alex@demo.curalink.test", "Alex"],
    ["otherDoc", "other.doctor@demo.curalink.test", "Other Doctor"],
  ]) {
    const r = await db.query(
      "insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id",
      [email, { full_name: name, role: "clinician" }],
    );
    users[key] = r.rows[0].id;
  }
  const { margaret, chen, alex, otherDoc } = users;

  console.log("Auth and seed");
  await test("sign-up creates a patient profile even if metadata claims clinician", async () => {
    const r = await db.query("select role from public.profiles where id = $1", [chen]);
    assert(r.rows[0].role === "patient", `role was ${r.rows[0].role}`);
  });
  let seed;
  await test("seed_demo runs as service role", async () => {
    seed = (await as(db, "service", "select public.seed_demo($1, $2, $3) as r", [margaret, chen, alex])).rows[0].r;
    assert(seed.slotIds.length === 2, "expected two slots");
  });
  await test("seed_demo is repeatable", async () => {
    seed = (await as(db, "service", "select public.seed_demo($1, $2, $3) as r", [margaret, chen, alex])).rows[0].r;
    const r = await db.query("select count(*)::int n from public.appointment_slots");
    assert(r.rows[0].n === 2, `expected 2 slots after re-seed, got ${r.rows[0].n}`);
  });
  await test("seed_demo keeps the team-approved Tamil and leaves French as draft", async () => {
    const r = await db.query(
      `select s.kind, t.language, t.review_status, t.reviewed_by, t.reviewed_at is not null as stamped
         from public.section_translations t join public.document_sections s on s.id = t.section_id
        where s.document_id = $1 order by s.position, t.language`, [seed.documentId]);
    const got = r.rows.map((x) => `${x.kind}:${x.language}:${x.review_status}`).join(",");
    assert(got === "follow-up:fr:draft,follow-up:ta:approved,medication:fr:draft,medication:ta:approved", got);
    assert(r.rows.filter((x) => x.language === "ta").every((x) => x.reviewed_by === chen && x.stamped), "Tamil reviewer not recorded");
  });
  await test("seed_demo is not callable by patients", () =>
    expectError(as(db, margaret, "select public.seed_demo($1, $2, $3)", [margaret, chen, alex]), /permission denied/));
  // A second clinician with no assignment to Margaret or Alex.
  await db.query("update public.profiles set role = 'clinician' where id = $1", [otherDoc]);
  const [slot1, slot2] = seed.slotIds;
  const section = seed.followUpSectionId;
  const alexSection = seed.secondPatientSectionId;

  console.log("Patient isolation");
  await test("Margaret reads her document with only approved translations", async () => {
    const doc = await rpc(db, margaret, "get_discharge_document", { p_document_id: seed.documentId });
    assert(doc.patientName === "Margaret Wilson", "wrong patient");
    assert(doc.sections.length === 3, "expected 3 sections");
    assert(doc.sections[0].kind === "follow-up" && doc.sections[0].clinicianId === chen, "follow-up not linked to Dr. Chen");
    assert(doc.sections[0].body.ta && doc.sections[1].body.ta, "approved Tamil (follow-up, medicines) should be shown");
    assert(!doc.sections[0].body.fr && !doc.sections[1].body.fr, "draft French must not be shown to the patient");
    assert(!doc.sections[2].body.ta, "warning signs stay English-only");
    assert(doc.clinicians[0].name === "Dr. Sarah Chen", "clinician name missing");
  });
  await test("Alex cannot open Margaret's document", () =>
    expectError(rpc(db, alex, "get_discharge_document", { p_document_id: seed.documentId }), "forbidden"));
  await test("Alex sees only his own documents, sections and profile rows", async () => {
    const d = await as(db, alex, "select patient_id from public.documents");
    assert(d.rows.length === 1 && d.rows[0].patient_id === alex, "saw other documents");
    const s = await as(db, alex, "select id from public.document_sections where patient_id = $1", [margaret]);
    assert(s.rows.length === 0, "saw Margaret's sections");
    const p = await as(db, alex, "select id from public.profiles where id = $1", [margaret]);
    assert(p.rows.length === 0, "saw Margaret's profile");
    const m = await as(db, alex, "select id from public.scheduled_doses");
    assert(m.rows.length === 0, "saw Margaret's doses");
  });
  await test("anonymous callers cannot use the operations or read tables", async () => {
    await expectError(rpc(db, "anon", "list_my_appointments", {}), /permission denied/);
    await expectError(as(db, "anon", "select * from public.documents"), /permission denied/);
  });

  console.log("Protected roles and assignments");
  await test("patient cannot make themselves a clinician", () =>
    expectError(as(db, margaret, "update public.profiles set role = 'clinician' where id = $1", [margaret]), /permission denied/));
  await test("patient can update their own language", async () => {
    const r = await as(db, margaret, "update public.profiles set preferred_language = 'ta' where id = $1", [margaret]);
    assert(r.rowCount === 1, "update did not apply");
  });
  await test("patient cannot create care assignments", () =>
    expectError(as(db, alex, "insert into public.care_assignments (patient_id, clinician_id) values ($1, $2)", [alex, otherDoc]), /permission denied/));
  await test("patient cannot write appointment requests or slot status directly", async () => {
    await expectError(as(db, margaret, "update public.appointment_slots set status = 'booked'"), /permission denied/);
    await expectError(
      as(db, margaret,
        "insert into public.appointment_requests (patient_id, clinician_id, slot_id, section_id, care_assignment_id, language, idempotency_key) values ($1,$2,$3,$4,$5,'en','x')",
        [margaret, chen, slot1, section, "a0000000-0000-4000-8000-000000000001"]),
      /permission denied/);
  });
  await test("patient cannot add slots for themselves or for Dr. Chen", async () => {
    const sql = "insert into public.appointment_slots (clinician_id, starts_at) values ($1, now() + interval '9 days')";
    await expectError(as(db, margaret, sql, [margaret]), /row-level security|must be a clinician/);
    await expectError(as(db, margaret, sql, [chen]), /row-level security/);
  });
  await test("Dr. Chen can add and remove her own open slot", async () => {
    const sql = "insert into public.appointment_slots (clinician_id, starts_at) values ($1, now() + interval '9 days') returning id";
    const id = (await as(db, chen, sql, [chen])).rows[0].id;
    const del = await as(db, chen, "delete from public.appointment_slots where id = $1", [id]);
    assert(del.rowCount === 1, "could not remove own slot");
  });

  console.log("Booking");
  await test("Margaret lists two available slots with Dr. Chen", async () => {
    const slots = await rpc(db, margaret, "list_available_slots", { p_clinician_id: chen });
    assert(slots.length === 2 && slots[0].timeZone === "America/Toronto", JSON.stringify(slots));
  });
  await test("unassigned clinician's slots are forbidden", () =>
    expectError(rpc(db, margaret, "list_available_slots", { p_clinician_id: otherDoc }), "forbidden"));
  let req;
  await test("Margaret requests slot 1: pending, slot held", async () => {
    req = await rpc(db, margaret, "request_appointment", {
      p_section_id: section, p_slot_id: slot1, p_language: "ta", p_idempotency_key: "m-1",
    });
    assert(req.status === "pending" && req.clinicianName === "Dr. Sarah Chen", JSON.stringify(req));
    const s = await db.query("select status from public.appointment_slots where id = $1", [slot1]);
    assert(s.rows[0].status === "held", `slot is ${s.rows[0].status}`);
  });
  await test("retry with the same key returns the same request (no duplicate)", async () => {
    const again = await rpc(db, margaret, "request_appointment", {
      p_section_id: section, p_slot_id: slot1, p_language: "ta", p_idempotency_key: "m-1",
    });
    assert(again.id === req.id, "created a duplicate");
    const n = await db.query("select count(*)::int n from public.appointment_requests where patient_id = $1", [margaret]);
    assert(n.rows[0].n === 1, `found ${n.rows[0].n} requests`);
  });
  await test("same key with different inputs is rejected", () =>
    expectError(rpc(db, margaret, "request_appointment", {
      p_section_id: section, p_slot_id: slot2, p_language: "ta", p_idempotency_key: "m-1",
    }), "idempotency_conflict"));
  await test("second active request for the same section is rejected", () =>
    expectError(rpc(db, margaret, "request_appointment", {
      p_section_id: section, p_slot_id: slot2, p_language: "ta", p_idempotency_key: "m-2",
    }), "already_requested"));
  await test("held slot disappears from the available list", async () => {
    const slots = await rpc(db, alex, "list_available_slots", { p_clinician_id: chen });
    assert(slots.length === 1 && slots[0].id === slot2, JSON.stringify(slots));
  });
  await test("Alex cannot book through Margaret's section", () =>
    expectError(rpc(db, alex, "request_appointment", {
      p_section_id: section, p_slot_id: slot2, p_language: "fr", p_idempotency_key: "a-x",
    }), "forbidden"));
  await test("Alex cannot take Margaret's held slot", () =>
    expectError(rpc(db, alex, "request_appointment", {
      p_section_id: alexSection, p_slot_id: slot1, p_language: "fr", p_idempotency_key: "a-0",
    }), "slot_unavailable"));
  await test("Alex cannot see or cancel Margaret's request", async () => {
    const mine = await rpc(db, alex, "list_my_appointments", {});
    assert(mine.length === 0, "saw Margaret's request");
    await expectError(rpc(db, alex, "cancel_appointment", { p_request_id: req.id }), "forbidden");
  });

  console.log("Clinician permissions");
  await test("Margaret cannot confirm her own request", () =>
    expectError(rpc(db, margaret, "confirm_appointment", { p_request_id: req.id }), "forbidden"));
  await test("an unassigned clinician cannot confirm or read it", async () => {
    await expectError(rpc(db, otherDoc, "confirm_appointment", { p_request_id: req.id }), "forbidden");
    const d = await as(db, otherDoc, "select id from public.documents");
    assert(d.rows.length === 0, "unassigned clinician saw documents");
  });
  await test("Dr. Chen sees the request and an open review item", async () => {
    const list = await rpc(db, chen, "list_my_appointments", {});
    assert(list.some((r) => r.id === req.id), "request not visible");
    const items = await as(db, chen, "select status from public.clinician_review_items where appointment_request_id = $1", [req.id]);
    assert(items.rows[0]?.status === "open", "no open review item");
  });
  await test("Dr. Chen reads Margaret's document and draft translations", async () => {
    const t = await as(db, chen, "select count(*)::int n from public.section_translations");
    assert(t.rows[0].n >= 4, "clinician should see drafts to review them");
  });
  await test("Dr. Chen approves the French follow-up translation; Margaret then sees it", async () => {
    await as(db, chen, "update public.section_translations set review_status = 'approved' where section_id = $1 and language = 'fr'", [section]);
    const doc = await rpc(db, margaret, "get_discharge_document", { p_document_id: seed.documentId });
    assert(doc.sections[0].body.fr && doc.sections[0].title.fr, "approved French not shown");
    const r = await db.query("select reviewed_by from public.section_translations where section_id = $1 and language = 'fr'", [section]);
    assert(r.rows[0].reviewed_by === chen, "reviewer not recorded");
  });
  await test("Dr. Chen confirms: confirmed, slot booked, review resolved; repeat is safe", async () => {
    const c = await rpc(db, chen, "confirm_appointment", { p_request_id: req.id });
    assert(c.status === "confirmed" && c.decidedAt, JSON.stringify(c));
    const again = await rpc(db, chen, "confirm_appointment", { p_request_id: req.id });
    assert(again.status === "confirmed", "repeat confirm failed");
    const s = await db.query("select status from public.appointment_slots where id = $1", [slot1]);
    assert(s.rows[0].status === "booked", `slot is ${s.rows[0].status}`);
    const i = await db.query("select status from public.clinician_review_items where appointment_request_id = $1", [req.id]);
    assert(i.rows[0].status === "resolved", "review item still open");
  });
  await test("Margaret sees the confirmed time", async () => {
    const mine = await rpc(db, margaret, "list_my_appointments", {});
    assert(mine[0].status === "confirmed" && mine[0].slotStart.endsWith("Z"), JSON.stringify(mine[0]));
  });

  console.log("Decline and cancellation");
  let alexReq;
  await test("Dr. Chen declines Alex's request; slot 2 is released", async () => {
    alexReq = await rpc(db, alex, "request_appointment", {
      p_section_id: alexSection, p_slot_id: slot2, p_language: "fr", p_idempotency_key: "a-1",
    });
    const d = await rpc(db, chen, "decline_appointment", { p_request_id: alexReq.id, p_reason: "Fictional: clinic closed" });
    assert(d.status === "declined" && d.declineReason, JSON.stringify(d));
    const s = await db.query("select status from public.appointment_slots where id = $1", [slot2]);
    assert(s.rows[0].status === "available", `slot is ${s.rows[0].status}`);
    await expectError(rpc(db, chen, "confirm_appointment", { p_request_id: alexReq.id }), "invalid_state");
  });
  await test("Margaret cancels her confirmed appointment; slot 1 reopens; repeat is safe", async () => {
    const c = await rpc(db, margaret, "cancel_appointment", { p_request_id: req.id });
    assert(c.status === "cancelled" && c.cancelledAt, JSON.stringify(c));
    const again = await rpc(db, margaret, "cancel_appointment", { p_request_id: req.id });
    assert(again.status === "cancelled", "repeat cancel failed");
    const slots = await rpc(db, margaret, "list_available_slots", { p_clinician_id: chen });
    assert(slots.length === 2, `expected 2 available, got ${slots.length}`);
  });

  console.log("Simultaneous requests for one slot");
  await test("two patients race for slot 1: exactly one wins", async () => {
    const args = (key) => ({ p_section_id: null, p_slot_id: slot1, p_language: "en", p_idempotency_key: key });
    const results = await Promise.allSettled([
      rpc(db, margaret, "request_appointment", { ...args("race-m"), p_section_id: section }),
      rpc(db2, alex, "request_appointment", { ...args("race-a"), p_section_id: alexSection }),
    ]);
    const ok = results.filter((r) => r.status === "fulfilled");
    const lost = results.filter((r) => r.status === "rejected");
    assert(ok.length === 1 && lost.length === 1, `fulfilled=${ok.length}`);
    assert(lost[0].reason.message === "slot_unavailable", `loser got ${lost[0].reason.message}`);
    const n = await db.query("select count(*)::int n from public.appointment_requests where slot_id = $1 and status in ('pending','confirmed')", [slot1]);
    assert(n.rows[0].n === 1, `${n.rows[0].n} active requests on one slot`);
  });
  await test("forced overlap: second caller waits on the lock, then gets slot_unavailable", async () => {
    // Release slot 1 again, then hold one transaction open while the other tries.
    const active = await db.query("select id, patient_id from public.appointment_requests where slot_id = $1 and status = 'pending'", [slot1]);
    await rpc(db, active.rows[0].patient_id, "cancel_appointment", { p_request_id: active.rows[0].id });
    const setUser = async (c, uid) => {
      await c.query("begin");
      await c.query("set local role authenticated");
      await c.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid, role: "authenticated" })]);
    };
    await setUser(db, margaret);
    await setUser(db2, alex);
    await db.query("select public.request_appointment($1, $2, 'en', 'lock-m')", [section, slot1]);
    const second = db2.query("select public.request_appointment($1, $2, 'fr', 'lock-a')", [alexSection, slot1]);
    await new Promise((r) => setTimeout(r, 300)); // second is now blocked on the slot row
    await db.query("commit");
    await expectError(second, "slot_unavailable");
    await db2.query("rollback");
  });
  await test("same-key retries in parallel create one request", async () => {
    const active = await db.query("select id, patient_id from public.appointment_requests where status = 'pending'");
    for (const r of active.rows) await rpc(db, r.patient_id, "cancel_appointment", { p_request_id: r.id });
    const call = (c) => rpc(c, alex, "request_appointment", {
      p_section_id: alexSection, p_slot_id: slot2, p_language: "fr", p_idempotency_key: "a-retry",
    });
    const [a, b] = await Promise.all([call(db), call(db2)]);
    assert(a.id === b.id, "two different requests were created");
  });

  console.log("Medications and check-ins");
  await test("Margaret marks a dose taken; Alex cannot change it", async () => {
    const dose = await db.query("select id from public.scheduled_doses where patient_id = $1 limit 1", [margaret]);
    const r = await as(db, margaret, "update public.scheduled_doses set status = 'taken' where id = $1", [dose.rows[0].id]);
    assert(r.rowCount === 1, "update failed");
    const stamped = await db.query("select recorded_at from public.scheduled_doses where id = $1", [dose.rows[0].id]);
    assert(stamped.rows[0].recorded_at, "recorded_at not set");
    const x = await as(db, alex, "update public.scheduled_doses set status = 'missed' where id = $1", [dose.rows[0].id]);
    assert(x.rowCount === 0, "Alex changed Margaret's dose");
  });
  await test("a worrying check-in opens a review item only Dr. Chen sees", async () => {
    await as(db, margaret,
      "insert into public.check_ins (patient_id, language, adherence, dizziness, chest_pain_or_breathing) values ($1, 'ta', 'taken', 'yes', 'no')",
      [margaret]);
    const items = await as(db, chen, "select summary from public.clinician_review_items where kind = 'check_in'");
    assert(items.rows.length === 1 && /dizziness/.test(items.rows[0].summary), JSON.stringify(items.rows));
    const hidden = await as(db, margaret, "select id from public.clinician_review_items");
    assert(hidden.rows.length === 0, "patient saw review items");
  });
  await test("patient cannot submit a check-in for someone else", () =>
    expectError(as(db, alex,
      "insert into public.check_ins (patient_id, adherence, dizziness, chest_pain_or_breathing) values ($1, 'taken', 'no', 'no')",
      [margaret]), /row-level security/));

  console.log("Doctor sign-up and account status");
  const signUp = async (email, meta) =>
    (await db.query("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", [email, meta])).rows[0].id;
  const profileOf = async (id) =>
    (await db.query("select role, account_status from public.profiles where id = $1", [id])).rows[0];
  const newDoc = await signUp("new.doctor@demo.curalink.test", { full_name: "New Doctor", requested_portal: "doctor" });
  await test("doctor sign-up creates a pending clinician", async () => {
    const p = await profileOf(newDoc);
    assert(p.role === "clinician" && p.account_status === "pending", JSON.stringify(p));
  });
  await test("patient sign-up (or any other portal value) creates an active patient", async () => {
    const a = await profileOf(await signUp("new.patient@demo.curalink.test", { requested_portal: "patient" }));
    const b = await profileOf(await signUp("sneaky@demo.curalink.test", { requested_portal: "admin", role: "clinician", account_status: "active" }));
    assert(a.role === "patient" && a.account_status === "active", JSON.stringify(a));
    assert(b.role === "patient" && b.account_status === "active", JSON.stringify(b));
  });
  await test("existing and seeded profiles are active", async () => {
    const p = await profileOf(chen);
    assert(p.role === "clinician" && p.account_status === "active", JSON.stringify(p));
  });
  await test("a pending doctor cannot approve themselves", () =>
    expectError(as(db, newDoc, "update public.profiles set account_status = 'active' where id = $1", [newDoc]), /permission denied/));
  await test("a pending doctor cannot change their role", () =>
    expectError(as(db, newDoc, "update public.profiles set role = 'clinician' where id = $1", [newDoc]), /permission denied/));
  await test("a pending doctor cannot add appointment slots", () =>
    expectError(as(db, newDoc,
      "insert into public.appointment_slots (clinician_id, starts_at) values ($1, now() + interval '9 days')", [newDoc]),
      /row-level security|active account/));
  await test("a pending doctor cannot be given care assignments", () =>
    expectError(as(db, "service",
      "insert into public.care_assignments (patient_id, clinician_id) values ($1, $2)", [margaret, newDoc]),
      /active account/));
  await test("a pending doctor can read only their own profile", async () => {
    const r = await as(db, newDoc, "select id from public.profiles");
    assert(r.rows.length === 1 && r.rows[0].id === newDoc, `saw ${r.rows.length} profiles`);
  });
  await test("a suspended clinician loses access to assigned patients", async () => {
    await db.query("update public.profiles set account_status = 'suspended' where id = $1", [chen]);
    try {
      const docs = await as(db, chen, "select id from public.documents where patient_id = $1", [margaret]);
      assert(docs.rows.length === 0, "suspended clinician still sees patient documents");
    } finally {
      await db.query("update public.profiles set account_status = 'active' where id = $1", [chen]);
    }
    const again = await as(db, chen, "select id from public.documents where patient_id = $1", [margaret]);
    assert(again.rows.length > 0, "reactivated clinician lost access");
  });
  await test("an approved doctor gains clinician powers", async () => {
    await as(db, "service", "update public.profiles set account_status = 'active' where id = $1", [newDoc]);
    const r = await as(db, newDoc,
      "insert into public.appointment_slots (clinician_id, starts_at) values ($1, now() + interval '9 days') returning id", [newDoc]);
    assert(r.rows.length === 1, "approved doctor could not add a slot");
    await db.query("delete from public.appointment_slots where clinician_id = $1", [newDoc]);
  });

  console.log("Demo reset");
  await test("re-running seed_demo restores the demo but keeps Dr. Chen's own slots", async () => {
    const own = (await as(db, chen,
      "insert into public.appointment_slots (clinician_id, starts_at) values ($1, now() + interval '20 days') returning id",
      [chen])).rows[0].id;
    await as(db, "service", "select public.seed_demo($1, $2, $3)", [margaret, chen, alex]);
    const kept = await db.query("select 1 from public.appointment_slots where id = $1", [own]);
    assert(kept.rows.length === 1, "seed deleted a non-demo slot");
    const demo = await db.query("select status from public.appointment_slots where id = any($1::uuid[])", [seed.slotIds]);
    assert(demo.rows.length === 2 && demo.rows.every((r) => r.status === "available"), "demo slots not reset");
    const reqs = await db.query("select count(*)::int n from public.appointment_requests");
    assert(reqs.rows[0].n === 0, "demo requests not cleared");
  });

  await db.end();
  await db2.end();
} catch (e) {
  failures.push(e.message);
  console.log(`  ERROR ${e.message}`);
} finally {
  await pg.stop().catch(() => {});
  rmSync(dataDir, { recursive: true, force: true });
}

console.log(`\n${passed} passed, ${failures.length} failed`);
process.exit(failures.length ? 1 : 0);
