# Supabase backend

Owner: Rukshan. Contract for React and VoiceOS: [docs/backend-contract.md](../docs/backend-contract.md).

| Path | What it is |
|---|---|
| `migrations/` | **Source of truth** for the database, applied in filename order. Never edit one that has been applied; add a new file instead. |
| `tests/run-local.mjs` | Applies the migrations to a throwaway local Postgres 17 and checks access rules and booking (43 checks). |
| `tests/supabase-stubs.sql` | Local stand-ins for Supabase roles and `auth.uid()`. Test-only: never run it on a Supabase project. |
| `scripts/seed-demo.mjs` | Creates or resets the fictional demo users and data on a Supabase project. |
| `seed.env.example` | Names the seed script needs. Copy to `.env.seed` (git-ignored). |

## Test locally (no Supabase account needed)

```bash
cd supabase
npx pnpm@10.34.3 install
npx pnpm@10.34.3 test
```

## Apply to the hosted project

Apply the migrations once, in order, with either:

- **Supabase CLI:** `npx supabase init` (keep the existing `migrations/`), `npx supabase link --project-ref ihuxygtlicyirvalfcuc`, then `npx supabase db push`. The CLI asks for the database password; type it yourself.
- **SQL Editor:** paste each file from `migrations/` in filename order and run it.

Use one method only, so the same migration is not applied twice.

Then seed the demo:

```bash
cp seed.env.example .env.seed   # fill in SUPABASE_SECRET_KEY and DEMO_PASSWORD privately
npx pnpm@10.34.3 seed:demo
```

## Reset the demo before presenting

```bash
cd supabase && npx pnpm@10.34.3 seed:demo
```

This uses the secret key and demo password from your git-ignored `supabase/.env.seed`. It:

- **Deletes every appointment request** from Margaret and Alex, including ones made through VoiceOS, and clears their review items and check-ins.
- **Recalculates the two slot dates** (10:30 four days out and 14:00 five days out, Toronto time), so both are free again.
- Keeps the team-approved Tamil translations approved and French as draft (migration `20261128200000`). Apply that migration to the hosted project first, or the reset sets Tamil back to draft.

Then sign out of the website so the demo starts signed out.

## Demo data (fictional)

- Patients: Margaret Wilson (Tamil) and Alex Tremblay (French, for access testing). Clinician: Dr. Sarah Chen, Maple Health Family Medicine Clinic.
- Margaret's discharge document has follow-up, medication and warning-sign sections. The follow-up section points to Dr. Chen through Margaret's care assignment.
- Two slots with Dr. Chen (10:30 four days out and 14:00 five days out, Toronto time), and two medication doses tomorrow morning.
- Content comes from `voiceos-integration/followup.ts`. The team approved the Tamil follow-up and medication text, so it is seeded as `approved` (reviewed by Dr. Chen). French is still `draft`: patients see English for it until Dr. Chen (or the content owner) sets `review_status = 'approved'`.
- Re-running `seed:demo` resets the two demo patients and the two demo slots to the starting state. Dr. Chen's other slots and other patients are left alone.

## Doctor accounts (dual-portal login)

`20261129000000_account_status.sql` adds `profiles.account_status` (`active` / `pending` / `suspended`). Existing profiles become `active`.

- Signing up through the **Patient** portal creates an active patient, as before.
- Signing up through the **Doctor** portal sends `requested_portal: "doctor"`, which creates a **pending** clinician. Any other metadata, including `role`, is still ignored.
- Pending or suspended clinicians get no clinician access. `my_role()`, `is_assigned_clinician()` and `assert_role()` only count active accounts, so they can't add slots, be assigned patients, or read patient records.
- Users can't change their own `role` or `account_status`.

To approve a doctor (administrator, SQL editor):

```sql
update public.profiles set account_status = 'active'
where id = '<user id>' and role = 'clinician' and account_status = 'pending';
```

Then add their `provider_details` and `care_assignments` as usual. Apply this migration **before** deploying the login frontend: the login reads `account_status`.

## Keys

- Website (`frontend/.env`): project URL and **publishable** key only.
- `SUPABASE_SECRET_KEY` bypasses Row Level Security. Use it only in `supabase/.env.seed` on your machine or in server code. Never put it in `frontend/`, Vercel's `VITE_` variables, Git or chat.
