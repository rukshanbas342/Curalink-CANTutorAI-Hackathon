# CuraLink backend contract (v0.2, implemented)

Owner: Rukshan (`feat/supabase-backend`). React (Engineer 3) and VoiceOS (Engineer 2) can build against this now.
Shapes match `frontend/src/features/voice/types.ts` on `feat/voiceos-assistant`, so the voice hook needs only thin adapters.
Ask before changing a name or field here; additions are fine.

## How to call it

All operations are Postgres functions called with the shared client in `frontend/src/lib/supabase.ts`:

```ts
const { data, error } = await supabase.rpc("request_appointment", { p_section_id, p_slot_id, p_language, p_idempotency_key });
```

- The caller must be signed in (Supabase Auth). The server reads the user from the session; never send a patient or clinician id to prove who you are.
- The server checks ownership, care assignments and slot state. Row Level Security also limits direct table reads.
- Ids are UUID strings. Times are ISO 8601 instants in UTC (`"2026-12-02T15:30:00Z"`); show them in `timeZone`.
- Languages: `"en" | "fr" | "ta"`.

## Types

```ts
type VoiceLanguage = "en" | "fr" | "ta";
type LocalizedText = Partial<Record<VoiceLanguage, string>>; // only clinician-approved translations are included

type DocumentSection = {
  id: string;
  kind: "follow-up" | "medication" | "warning-signs" | "other";
  title: LocalizedText;
  body: LocalizedText;
  clinicianId?: string; // set on follow-up sections: the assigned clinician to book with
};

type Clinician = { id: string; name: string; clinic: string; timeZone: string };

type DischargeDocument = {
  id: string;
  patientName: string;
  sourceLanguage: VoiceLanguage;
  sections: DocumentSection[]; // ordered
  clinicians: Clinician[];
};

type Slot = {
  id: string;
  clinicianId: string;
  start: string; // ISO instant
  durationMinutes: number;
  timeZone: string; // IANA, e.g. "America/Toronto"
};

type AppointmentStatus = "pending" | "confirmed" | "declined" | "cancelled";

type AppointmentRequest = {
  id: string;
  status: AppointmentStatus;
  patientId: string;
  patientName: string;
  clinicianId: string;
  clinicianName: string;
  documentId: string;
  sectionId: string;
  slotId: string;
  slotStart: string;
  durationMinutes: number;
  timeZone: string;
  language: VoiceLanguage;
  requestedAt: string;
  decidedAt: string | null; // confirmed or declined
  declineReason: string | null;
  cancelledAt: string | null;
};

type BookingErrorCode =
  | "not_authenticated" // no session
  | "forbidden" // not your record, or not the assigned clinician
  | "not_found"
  | "invalid_input" // e.g. section is not a follow-up, bad language, missing key
  | "slot_unavailable" // someone else holds it, or it is in the past
  | "already_requested" // you already have an active request for this section
  | "invalid_state" // e.g. confirming a cancelled request
  | "idempotency_conflict"; // same idempotency key reused with different inputs

type BookingError = { code: BookingErrorCode; message: string };
```

Errors come back as the Supabase `error` object: `error.message` is the `BookingErrorCode`, `error.details` is a readable message.

```ts
const toBookingError = (e: { message: string; details?: string }): BookingError => ({
  code: e.message as BookingErrorCode,
  message: e.details ?? e.message,
});
```

## Operations

| Operation | Caller | Input | Returns |
|---|---|---|---|
| `get_discharge_document` | patient (own), assigned clinician | `p_document_id` | `DischargeDocument` |
| `list_available_slots` | patient assigned to the clinician, or that clinician | `p_clinician_id`, optional `p_from`, `p_to` (ISO) | `Slot[]`, future and available only, by start time |
| `request_appointment` | patient | `p_section_id`, `p_slot_id`, `p_language`, `p_idempotency_key` | `AppointmentRequest` with `status: "pending"` |
| `confirm_appointment` | clinician the request is addressed to | `p_request_id` | `AppointmentRequest` with `status: "confirmed"` |
| `decline_appointment` | clinician the request is addressed to | `p_request_id`, optional `p_reason` | `AppointmentRequest` with `status: "declined"` |
| `cancel_appointment` | the patient, or the addressed clinician | `p_request_id` | `AppointmentRequest` with `status: "cancelled"` |
| `list_my_appointments` | patient or clinician | none | `AppointmentRequest[]` you can see, newest first |

Rules:

- **Slots:** `available` → `held` when requested → `booked` when confirmed. Decline or cancel makes it `available` again.
- **One holder per slot.** Two patients racing for one slot: one gets `pending`, the other gets `slot_unavailable`.
- **Retries:** generate one `p_idempotency_key` (e.g. `crypto.randomUUID()`) per booking attempt and reuse it on retry. The same key returns the same request instead of creating a duplicate.
- **Confirm, decline and cancel are safe to repeat:** repeating the same action returns the current request.
- **The clinician is taken from the section.** The slot must belong to the clinician assigned to that follow-up section.

## Example

```json
// request_appointment → data
{
  "id": "6c1f…",
  "status": "pending",
  "patientId": "…", "patientName": "Margaret Wilson",
  "clinicianId": "…", "clinicianName": "Dr. Sarah Chen",
  "documentId": "…", "sectionId": "…",
  "slotId": "…", "slotStart": "2026-12-02T15:30:00Z", "durationMinutes": 30,
  "timeZone": "America/Toronto", "language": "ta",
  "requestedAt": "2026-11-28T18:02:11Z",
  "decidedAt": null, "declineReason": null, "cancelledAt": null
}
```

## VoiceOS adapters

```ts
getSlots: async (clinicianId) => {
  const { data, error } = await supabase.rpc("list_available_slots", { p_clinician_id: clinicianId });
  return error ? [] : data;
},
onBook: async (r) => {
  const { error } = await supabase.rpc("request_appointment", {
    p_section_id: r.sectionId, p_slot_id: r.slotId, p_language: r.language,
    p_idempotency_key: `${r.sectionId}:${r.slotId}`, // stable per choice, so retries are safe
  });
  if (!error) return { ok: true };
  return { ok: false, reason: error.message === "slot_unavailable" ? "unavailable" : "error", message: error.details };
},
```

## Tables (read directly with RLS)

`profiles`, `provider_details`, `care_assignments`, `discharge_episodes`, `documents`, `document_sections`, `section_translations`, `appointment_slots`, `appointment_requests`, `medication_plans`, `scheduled_doses`, `check_ins`, `clinician_review_items`. The migrations in `supabase/migrations/` are the source of truth for columns.

Translations: a patient sees only `approved` ones; the assigned clinician sees drafts and approves with `update section_translations set review_status = 'approved'` (reviewer and time are recorded).

Direct writes allowed to signed-in users: a patient may update their own `profiles` name, language and time zone; mark their own `scheduled_doses` as `taken`/`missed`/`skipped`; and insert their own `check_ins`. A clinician may add or remove their own available slots and resolve their own review items. Everything else goes through the operations above or the server.

## Demo ids (after `seed:demo`)

Fixed, so fixtures can use them: Margaret's document `d0000000-0000-4000-8000-000000000001`, her follow-up section `50000000-0000-4000-8000-000000000001`, slots `51000000-0000-4000-8000-000000000001` and `…0002`. User ids come from Supabase Auth; `seed:demo` prints them.

## Website sign-in (demo)

The website signs in with Supabase Auth (`signInWithPassword`) through a Patient / Doctor portal page (`frontend/src/features/auth/`, logic in `frontend/src/lib/auth.ts`). After sign-in the app reads `profiles.role` and `profiles.account_status`. If the role does not match the chosen portal, or the account is not `active`, the session is revoked (`signOut({ scope: "local" })`) and the user is told which portal to use. Doctor sign-ups send `requested_portal: "doctor"` and start `pending` (see `supabase/README.md`). Signed in, the workspace is fixed to the stored role. Use the fictional demo accounts. The presenter types the password; it is never in code, Git, a `VITE_` variable or the build. Signed in as a patient, *My appointments* uses `list_my_appointments`, `list_available_slots`, `request_appointment` and `cancel_appointment` (`frontend/src/lib/supabaseAppointmentService.ts`). Signed in as a clinician, the doctor Overview lists requests with Confirm and Decline. Signed out, the site keeps the local browser-only demo and labels it.
