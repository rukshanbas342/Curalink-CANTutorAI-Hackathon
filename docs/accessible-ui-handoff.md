# Accessible patient UI: handoff for Engineer 3

Branch: `feat/accessible-ui`. **`src/App.tsx` is untouched.** `PatientExperience` keeps the same props, so your current integration keeps working without changes.

All paths below are relative to `frontend/src/`.

## 1. What's new

| Area | File | Purpose |
|---|---|---|
| i18n | `i18n/I18nProvider.tsx` | `I18nProvider`, `useI18n()`, `translate(lang)` |
| | `i18n/languages.ts` | Interface languages (en, fr, es, pa, hi), spoken languages, `languageName`, `formatList` |
| | `i18n/messages/{en,fr,es,pa,hi}.ts` | Message dictionaries. `en.ts` defines the keys; TypeScript enforces the rest |
| Accessibility | `components/accessibility/LanguageSelector.tsx` | Native-script language picker |
| | `components/accessibility/DocumentReader.tsx` | Transcript + section/word highlight + sticky controls |
| | `components/accessibility/PlaybackControls.tsx` | Play/pause/resume, previous/next, repeat, slower, stop |
| | `components/accessibility/VoiceTranscript.tsx` | Live caption + editable "what I heard" review |
| | `components/accessibility/useFocusTrap.ts` | Dialog focus trap, Escape, focus return |
| Voice OS | `components/voice-os/VoiceAssistant.tsx` | Assistant dialog (bottom sheet on mobile, side panel on desktop) |
| | `components/voice-os/VoiceAssistantButton.tsx` | Floating mic button |
| | `components/voice-os/VoiceInteraction.tsx` | Mic + state label for every state |
| | `components/voice-os/VoiceResponse.tsx` | Answer text + action buttons + repeat/stop |
| | `components/voice-os/VoiceWaveform.tsx` | Decorative waveform (respects reduced motion) |
| Doctors | `components/doctors/DoctorCard.tsx` | Card with heart save toggle |
| | `components/doctors/DoctorSearch.tsx` | Search box |
| | `components/doctors/DoctorFilters.tsx` | Specialty + language filters, chips, Clear all; collapsible below `lg` |
| | `components/doctors/LanguageFilter.tsx` | Multi-select spoken languages |
| | `components/doctors/SavedDoctors.tsx` | Saved list + empty state |
| Appointments | `components/appointments/AppointmentConfirmation.tsx` | Confirmation card |
| | `components/appointments/AppointmentStatus.tsx` | Status badge (icon + text + colour) |
| Integrations (no UI) | `lib/voice-os/types.ts` | `VoiceOSAdapter`, `VoiceIntent`, `VoiceReply`, `VoiceState` |
| | `lib/voice-os/intents.ts` | On-device multilingual intent parser (`onDeviceVoiceOS`) |
| | `lib/voice-os/useVoiceAssistant.ts` | State machine: listen → review → interpret → act → reply |
| | `lib/speech/useSpeechRecognition.ts` | Microphone + permission errors (Web Speech API) |
| | `lib/speech/useSpeechPlayback.ts` | Read-aloud with section and word tracking |
| | `lib/appointmentService.ts` | `AppointmentService` interface + `demoAppointmentService` |
| | `lib/documentService.ts` | `DocumentService` interface + `demoDocumentService` |
| | `lib/doctorDirectory.ts` | Language codes from existing doctor data; search/filter |
| Patient pages | `features/patient/*Page.tsx`, `BookingDialog.tsx` | Home, Appointments, Medications, Care plan, Documents, Check-in |
| | `features/patient/voiceCommands.ts` | Intent → navigation + translated reply |
| | `features/patient/labels.ts` | Builds component `labels` from `t()` |
| Data | `data/documents.ts` | Fictional discharge summary + medication instructions in 5 languages |

Removed: `features/patient/FindCare.tsx` (replaced by `AppointmentsPage`), the "Demo provider" badge, the Doctors nav item, and the "All" filter.

Small shared edits: `Icon` (new icons and a `filled` prop), `Modal` (optional `closeLabel`), `RoleSwitch` (optional `labels`), and `index.css` (white background, focus ring, Indic font fallbacks, waveform animation).

## 2. Imports

```ts
import { PatientExperience } from "./features/patient/PatientExperience";
import { I18nProvider, useI18n, translate } from "./i18n/I18nProvider";
import { AppointmentConfirmation } from "./components/appointments/AppointmentConfirmation";
import { VoiceAssistant } from "./components/voice-os/VoiceAssistant";
import { DocumentReader } from "./components/accessibility/DocumentReader";
import type { VoiceOSAdapter } from "./lib/voice-os/types";
import type { AppointmentService } from "./lib/appointmentService";
import type { DocumentService } from "./lib/documentService";
```

## 3. `PatientExperience` props

The existing props are unchanged: `taken`, `onMedication`, `onCheckIn`, `onRoleChange` and `reviewed`. Three optional props are new:

| Prop | Default | Pass this when |
|---|---|---|
| `voiceOS?: VoiceOSAdapter` | `onDeviceVoiceOS` | The real Voice OS / NLU is ready |
| `appointmentService?: AppointmentService` | `demoAppointmentService` (localStorage) | Supabase/clinic booking exists |
| `documentService?: DocumentService` | `demoDocumentService` (static data) | Documents/translation come from the backend |

## 4. Translations

- `PatientExperience` wraps itself in `I18nProvider`, so you don't need to add one. Anything outside it that calls `useI18n()` needs its own provider.
- The choice is stored in `localStorage["curalink-interface-language"]` and applied to `<html lang dir>`, which is restored when leaving the patient view.
- To add a language: add it to `INTERFACE_LANGUAGES`, copy `messages/en.ts`, and register it in `messages/index.ts`. `tsc` lists any missing keys.
- Every presentational component takes translated `labels` or strings. Use the builders in `features/patient/labels.ts`.
- **Every non-English string needs review by a fluent speaker before the demo**, and clinical wording needs approval.

## 5. Voice OS integration

```ts
const realVoiceOS: VoiceOSAdapter = {
  mode: "connected",
  async interpret(utterance, { language }) {
    // Call Voice OS / LLM and map the result to a VoiceIntent:
    // emergency | switch_language | open_documents | read_document | next_appointment
    // | book_follow_up | find_doctor | unknown
    return { type: "find_doctor", languages: ["pa"] };
  },
};
<PatientExperience {...props} voiceOS={realVoiceOS} />
```

- Speech recognition (`useSpeechRecognition`) and read-aloud (`useSpeechPlayback`) can be swapped for cloud ASR/TTS as long as they return the same shapes.
- Safety rules live in `voiceCommands.ts`:
  - Booking only opens the flow; it never books.
  - Urgent symptoms always get the 911 message.
  - Nothing reports success for an unconnected integration.
- Recognised speech always goes to the transcript review step before anything runs.
- Rerun the parser test with `node src/lib/voice-os/intents.check.ts` (37 commands in 5 languages).

## 6. Appointment confirmation example

```tsx
const when = formatAppointment(appointment, locale); // date, time, timeZone in the patient's language
<AppointmentConfirmation
  clinician={appointment.clinician}
  clinic={appointment.clinic}
  location={appointment.location}            // omit if unknown, never invent one
  date={when.date}
  time={when.time}
  timeZone={when.timeZone}
  status={appointment.status}                // draft | requested | confirmed | declined | cancelled | unavailable
  statusLabel={statusLabel(t, appointment.status)}
  statusMessage={statusMessage(t, appointment.status)}
  labels={confirmationLabels(t)}
  busy={sending}
  onConfirm={() => service.request(appointment)} // shown for drafts only
  onChange={() => openSlotPicker()}
  onCancel={() => service.cancel(appointment.id)} // the card asks "are you sure?" first
/>
```

## 7. Open items and dependencies

- **No doctor in `data/doctors.ts` speaks Punjabi**, so "Find a doctor who speaks Punjabi" honestly returns none. A Punjabi-speaking doctor needs adding to the directory (Supabase or content).
- Booking is demo-only: requests sit in localStorage, the status never reaches "Confirmed", and the clinic location is unknown. Connect `AppointmentService`.
- In the demo, the 4:30 PM slot on the first day always comes back as "slot no longer available", so that state can be shown.
- Documents are pre-translated static content. Live translation means implementing `DocumentService.load()`.
- Read-aloud depends on the device's voices. Many devices have no Punjabi (`pa-IN`) voice, and the reader then shows a notice instead of failing silently.
- Speech recognition needs Chrome or Edge (Web Speech API). Other browsers get the typing fallback.
- Word highlighting depends on the browser reporting word boundaries. Section highlighting always works.
- Not done: right-to-left interface languages (Arabic and Urdu are spoken-language filters only), and translating the doctor dashboard.

## 8. Natural voice (ElevenLabs) and Tamil documents

- `lib/speech/useSpeechPlayback.ts` now speaks with ElevenLabs through `api/tts.ts` (see `lib/speech/cloudVoice.ts`) and falls back to the browser voice if that is unavailable. Same `SpeechPlayback` shape, so no component changes. Word highlighting only happens with the browser voice; section highlighting always works.
- Needs `ELEVENLABS_API_KEY` in Vercel (server-only, no `VITE_` prefix) or `frontend/.env.local` for `pnpm dev`. Each new section read costs credits; repeats in the same visit are cached.
- Both documents now have **Tamil** content, selectable per document while the interface stays in another language. It is an **unreviewed draft**: a Tamil speaker and the clinician must approve it.
- `features/voice/` (a separate voice panel) is not mounted; the Ask CuraLink assistant and document reader are the patient-facing voice UI.

## 9. Speaking languages in "Ask CuraLink"

The panel's **Speak in** choice (English, French, Spanish, Punjabi, Hindi, Tamil) sets what the
microphone listens for and what the assistant replies in. It follows the interface language until
the patient picks another. Menus are unchanged.

To add a language: add it to `src/i18n/voiceLanguages.ts` (reply strings), add keywords and
language names in `src/lib/voice-os/intents.ts`, and add cases to `intents.check.ts`.

Punjabi and Urdu are not supported by the ElevenLabs model, so they use the browser's voice.
Tamil assistant strings and keywords are unreviewed drafts.
