# Voice assistant (`src/features/voice`)

Lets a patient say **“Read my follow-up instructions”**, hear that section in their language, then say **“Book that appointment”**, pick a time, hear it read back and confirm. English and French, with a button or text alternative for every voice command.

Owner: VoiceOS assistant branch (`feat/voiceos-assistant`). Mounting it in the discharge reader is Engineer 3's job; this folder does not touch `App.tsx`.

## Mount it (for Engineer 3)

```tsx
import { VoiceAssistant } from "../voice";
import type { BookingRequest, BookingResult, DischargeDocument, Slot } from "../voice";

<VoiceAssistant
  document={dischargeDocument} // DischargeDocument
  sectionId={openSectionId} // optional: section open in the reader
  language={patientLanguage} // "en" | "fr"
  getSlots={(clinicianId) => api.getSlots(clinicianId)} // Promise<Slot[]>
  onBook={(request) => api.requestAppointment(request)} // Promise<BookingResult>
  onSectionFocus={(id) => scrollToSection(id)} // optional
/>;
```

Working example with fixtures (no backend needed):

```tsx
import { VoiceAssistant, createFixtureBooking, sampleDocument } from "../voice";

const booking = createFixtureBooking();

<VoiceAssistant
  document={sampleDocument}
  language="en"
  getSlots={booking.getSlots}
  onBook={booking.onBook}
/>;
```

Need a custom layout? `useVoiceAssistant(sameProps)` returns the state and actions; `VoiceAssistant.tsx` shows how to use them.

### Props

| Prop                    | Type                     | Notes                                                                                                                                                                                                                                                                                               |
| ----------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `document`              | `DischargeDocument`      | Sections with per-language **reviewed** text, plus the clinicians. A section is read verbatim. Leave a language out until it is reviewed: the assistant then says so and reads the English text.                                                                                                    |
| `sectionId`             | `string?`                | Section open in the reader. Used when the patient says “read” or “book”.                                                                                                                                                                                                                            |
| `language`              | `"en" \| "fr"`           | Changing it (or `document.id`) resets the conversation.                                                                                                                                                                                                                                             |
| `getSlots(clinicianId)` | `Promise<Slot[]>`        | Called every time times are offered, so availability is fresh. Rejecting shows “couldn't load times, nothing was booked”.                                                                                                                                                                           |
| `onBook(request)`       | `Promise<BookingResult>` | Called **only** after the patient explicitly confirms the read-back, and at most once per confirmation. Return `{ ok: true }`, `{ ok: false, reason: "unavailable" }` (slot taken: the assistant apologises and offers fresh times) or `{ ok: false, reason: "error" }`. A throw counts as `error`. |
| `onSectionFocus(id)`    | optional                 | Called when a section is read so the reader can highlight or scroll to it.                                                                                                                                                                                                                          |
| `speechAdapter`         | optional                 | Replace browser speech (tests or another provider).                                                                                                                                                                                                                                                 |
| `className`             | optional                 | Extra classes for the panel.                                                                                                                                                                                                                                                                        |

`BookingRequest` = `{ documentId, sectionId, clinicianId, slotId, slotStart (ISO), timeZone (IANA), language }`.
All types live in [`types.ts`](./types.ts). Align them with `docs/backend-contract.md` when it exists (it does not yet).

### State exposed to the UI (`useVoiceAssistant`)

`status`: `idle | listening | processing | speaking | mic-denied | error` · `phase`: `idle | choosing-section | choosing-clinician | loading-slots | choosing-slot | confirming | submitting` · `transcript` · `messages` (what was said, with language) · `options` (numbered choices) · `confirmation` (clinician, clinic, date/time/time zone) · `error` · `canListen` / `canSpeak`. Actions: `startListening`, `stopListening`, `stop`, `sendText`, `readFollowUp`, `repeatSlowly`, `book`, `choose(n)`, `confirm`, `change`, `cancel`. Microphone and playback are released on `stop` and on unmount.

## Behaviour

1. **Read**: reads the open follow-up section, or the only one. Several follow-ups → asks which (numbered).
2. **Repeat more slowly**: replays the last thing said at 0.75× speed.
3. **Book**: uses the clinician linked to the section just read. No linked clinician → asks which.
4. **Pick a time** by number (“option 2”, “la deuxième”) or button.
5. **Read-back**: clinician, clinic, exact date, time and time zone, then “confirm / change / cancel”. Only an explicit confirm, without negation (“don't send” never counts), calls `onBook`. Input is ignored while sending, and duplicate recognition events within 2 s are dropped. “Your request was sent” is spoken only after `onBook` returns `ok: true`.

## What is verified and what is simulated

| Area                                                                    | Status                                                                                    |
| ----------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Conversation rules (31 tests, `pnpm test:voice`)                        | **Verified with simulated transcripts**, no microphone                                    |
| Component renders in EN and FR, with and without browser speech support | **Verified** (server render)                                                              |
| Type check, formatting, production build                                | **Verified**                                                                              |
| Real microphone recognition (Chrome/Safari Web Speech API), EN and FR   | **Not yet tested.** Needs a person: open `/voice-demo.html`                               |
| Spoken playback, EN and FR voices                                       | **Not yet tested.** Depends on voices installed on the device                             |
| VoiceOS Dictation into the text box (auto-sends after 0.8 s)            | **Not yet tested.** Auto-send assumes dictation inserts whole phrases; Enter always works |
| Booking                                                                 | **Simulated** in memory (`createFixtureBooking`): 2 fictional slots                       |

### What VoiceOS supports (docs.voiceos.com, checked Nov 2026)

- **No browser SDK, web API or telephony.** A web page cannot use VoiceOS for microphone, recognition or playback.
- **Dictation Mode** (hold `fn`) types speech into any focused text field. That is how VoiceOS reaches this module.
- **Agent Mode** calls tools from a local integration (our `voiceos-integration/` folder). Adding “read follow-up” and “request appointment” tools there is a possible next step once bookings live in Supabase.
- No published list of supported speech languages. French must be tested by voice.

So in-page voice uses the browser's Web Speech API (`speech.ts`). Chrome sends audio to Google for recognition: **fictional data only**.

## Open dependencies

- **Language:** French is implemented as the second language. The content teammate must confirm it, and a fluent speaker must review every French string in `strings.ts` and the sample document. Adding Hindi means adding a `hi` entry to `strings.ts` and the `VoiceLanguage` type.
- **Backend:** `docs/backend-contract.md` is needed for real `getSlots` / `onBook`.
- **Clinical wording:** sample instructions in `fixtures.ts` are placeholders until approved.

## Try it locally

```sh
cd frontend
npx pnpm@10.34.3 dev          # then open http://localhost:8443/voice-demo.html
npx pnpm@10.34.3 test:voice   # conversation tests
```

The test page is not deployed: Vite builds only `index.html`.
