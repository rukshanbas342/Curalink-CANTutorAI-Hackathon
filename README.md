# CuraLink

Multilingual post-discharge follow-up: medication reminders, voice check-ins through VoiceOS, and a care-team dashboard that flags concerning answers for human review.

**Live:** https://curalink.runs-on.dev · Hackathon prototype · **Fictional data only** · Not an emergency service · No diagnosis or dosage advice

## Repository layout

```
frontend/                     Website (React + Vite + Tailwind), deployed by Vercel on every merge to main
  src/App.tsx                 Shared state between the doctor and patient views (keep small)
  src/types.ts                Shared types: change only with the team's agreement
  src/components/             Shared UI: Icon, Modal, Badge, button/panel styles, logo
  src/data/                   Demo data and voice scripts (patients, doctors, scripts)
  src/lib/supabase.ts         The one Supabase client
  src/features/doctor/        Doctor dashboard: one file per page
  src/features/patient/       Patient app: one file per page
voiceos-integration/          VoiceOS integration (voice check-ins), runs on a Mac with VoiceOS
.github/                      CI checks and the pull request template
```

## Who owns what

Pick an area, work on files in that area, and you'll rarely conflict with anyone.

| Area | Main files |
|---|---|
| VoiceOS and voice flow | `voiceos-integration/`, `src/data/scripts.ts` |
| Supabase and data | Supabase project, `src/lib/supabase.ts`, new `src/lib/*.ts` data functions |
| Doctor dashboard | `src/features/doctor/` |
| Patient app | `src/features/patient/` |
| Design and accessibility | `src/components/`, `src/index.css` |
| Clinical content and pitch | `src/data/scripts.ts`, `ImpactView.tsx`, `ImplementationView.tsx`, flag rules in `voiceos-integration/store.ts` |

## Setup

```sh
git clone https://github.com/rukshanbas342/Curalink-CANTutorAI-Hackathon.git
cd Curalink-CANTutorAI-Hackathon/frontend
npx pnpm@10.34.3 install        # or `pnpm install` if you have pnpm
npx pnpm@10.34.3 dev            # http://localhost:8443
```

The shared Supabase URL and publishable key are already in `frontend/.env`, so no setup is needed. To use different values on your machine only, copy `.env.example` to `.env.local` (it overrides `.env` and is never committed). For the VoiceOS integration, see [voiceos-integration/README.md](voiceos-integration/README.md).

## Workflow

1. **Start from the latest main:** `git switch main && git pull`
2. **Make a branch:** `git switch -c feature/<short-name>` (e.g. `feature/supabase-checkins`, `feature/doctor-alerts`)
3. **Commit small and often.** Pull main into your branch at least every couple of hours: `git pull origin main`
4. **Before pushing,** run in `frontend/`: `npx pnpm@10.34.3 format` then `npx pnpm@10.34.3 check`
5. **Push and open a pull request** into `main`. CI must be green. Vercel posts a preview link on the PR.
6. **Merge** once it works on the preview. Delete the branch after merging.

Every merge to `main` goes live on the website within about a minute.

### Rules that keep merges painless

- **New page or panel = new file** in your feature folder. Only add a line to `DoctorWorkspace.tsx` or `PatientExperience.tsx` to show it.
- **Don't reformat or move code you aren't changing.** Run `pnpm format` so everyone's formatting matches.
- **Shared files** (`App.tsx`, `types.ts`, `components/`, `package.json`): keep edits small and tell the team in chat.
- **Adding a package?** Say so first. Two people changing `pnpm-lock.yaml` at once causes conflicts.
- **Database changes:** Rukshan owns the Supabase schema. Ask before changing tables, and copy the SQL into `supabase/` so the team can see it.

## Secrets and data

- `frontend/.env` is committed on purpose and holds only the **public** Supabase URL and **publishable** key (Supabase: "can be safely shared publicly"). Data is protected by Row Level Security, not by hiding this key.
- Never commit `.env.local`, a `sb_secret_` / service_role key, a database password, or a connection string. Git ignores `.env*` files except `.env` and `.env.example` in `frontend/`.
- The website may use only the Supabase **anon / publishable** key. The **service_role** key never goes in `frontend/`.
- Use fictional patients only. Don't speak or type real health information into VoiceOS or the site.
