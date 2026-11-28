# CuraLink VoiceOS integration (prototype)

Voice check-ins through VoiceOS, using **fictional data only**. Not an emergency
service, not continuously monitored, and no diagnosis or dosage advice.

## Setup
```sh
cd voiceos-integration
BUN=/Applications/VoiceOS.app/Contents/Resources/bun-runtime/bun   # macOS; or your own bun
$BUN install
$BUN verify.ts
```

## Install in VoiceOS
Settings -> Agent Mode -> Integrations -> Install from folder -> choose this folder
(menu names may differ by version). Press Reload after editing files.

## If your VoiceOS has no "Install from folder"

Use the Node build instead (needs `node` installed):

```sh
$BUN build server.ts --target=node --outfile dist/server.mjs
```

In VoiceOS: **Apps -> Custom -> Create**, then paste `node <full path to>/voiceos-integration/dist/server.mjs`.
VoiceOS ignores the manifest this way, so the Node build asks for booking and check-in approval in a
macOS dialog (nothing is sent without a click) and reads the ElevenLabs key from
`frontend/.env.local`. The quick voice phrases (intents) are not available. Rebuild after editing,
then reconnect. Test with `bun run verify:custom`.

## Voice test (hold option + control)
| Language | Say |
|---|---|
| English | "Start a CuraLink check-in for patient A" |
| French | "Commence le suivi CuraLink du patient B" |
| Tamil | "CuraLink நோயாளி C க்கான பரிசோதனையைத் தொடங்கு" |

Then answer the three questions in one sentence, for example "I took it, I feel
dizzy, no chest pain", review the confirmation card, and save. Finally ask
"Who needs review today?"

Saved check-ins are in `data/checkins.json` and appointment requests in
`data/appointment-requests.json`. Delete them to reset the demo.

## Follow-up instructions and appointment booking

| Say (hold option + control) | Tool | What happens |
|---|---|---|
| "Read my follow-up instructions" / "எனது பின்தொடர் வழிமுறைகளைப் படி" | `read_follow_up` | Reads the section aloud in the patient's language (Tamil by default), word for word |
| "Repeat that more slowly" | `read_follow_up` (slow) | Reads it again at 0.8× speed |
| "Book that appointment" / "அந்தச் சந்திப்பை முன்பதிவு செய்" | `list_appointment_slots` | Shows Dr. Chen's two fictional times |
| "The first one" | `request_appointment` | VoiceOS shows a confirmation card (clinician, clinic, date, time, time zone). Only **Send request** sends it |

Sections without a reviewed translation (the warning signs) are read in English with a notice.

### Voice: ElevenLabs (needed for Tamil audio)

1. In ElevenLabs: **Developers → API Keys → Create key**, Text to Speech access only.
2. In VoiceOS: open the CuraLink integration → **Configure** → paste it into **ElevenLabs API key**.
   It is stored encrypted on this Mac. Never put it in this repo or a chat.
3. Press **Reload** on the integration.

Without a key, English and French use the Mac's built-in voices (Samantha, Amélie), and Tamil is
shown as text only, because macOS has no Tamil voice installed by default.

## Before presenting
- French and Tamil text (check-in questions and follow-up notes) needs review by a fluent speaker.
- Flag rules in `store.ts` need clinical approval.
- Confirmation card labels are English only.
- `store.ts` is a local stand-in until the backend exists.

## Saving appointment requests to Supabase (Node build)

By default, requests are saved on this Mac. To send them to the team database instead:

1. Ask Rukshan for the demo password. Share it privately, never in chat or Git.
2. Put it in `voiceos-integration/.env.local` (git-ignored): `CURALINK_PATIENT_PASSWORD=...`
   (optional `CURALINK_PATIENT_EMAIL`, default `margaret@demo.curalink.test`).
3. Run `bun run check:backend`. It signs in and lists the open times; it sends nothing.
4. Restart the CuraLink app in VoiceOS.

The Supabase address and publishable key come from `frontend/.env`. `list_appointment_slots` and
`request_appointment` then call the operations in [the backend contract](../docs/backend-contract.md),
and the approval dialog still comes first. If Supabase fails, the patient is told; nothing is saved
locally instead. Remove the password to go back to local demo mode (useful as a venue backup).

Still local: instructions read aloud (`followup.ts`, because the database hides unreviewed Tamil)
and check-ins.

## VoiceOS drives the website (`ask_curalink`)

Say anything to VoiceOS, in any language: "Show my next steps in Tamil", "Which pills do I take in
the morning?", "Find a doctor who speaks French". `ask_curalink`:

1. Understands it with the same brain as the website's Ask CuraLink panel: the site's `/api/intent`
   (OpenAI, server side), with the site's keyword rules as fallback. Emergencies are caught on the
   Mac first and always get the 911 message.
2. Reads the answer aloud on the Mac from the same documents the website shows
   (`frontend/src/data/documents.ts`). VoiceOS speaks it because browsers block sound in a new tab.
3. Opens the website on that page in the default browser, with an "Opened by VoiceOS" banner.

Which site: `CURALINK_SITE_URL` if set, else `http://localhost:8443` when the dev server is running,
else https://curalink.runs-on.dev. Try it without VoiceOS: `bun check-ask.ts "What are my next steps"`
(opens nothing, plays nothing, prints the link).

Bookings made in VoiceOS appear on the website under Appointments when signed in as the demo patient.

## Website "Ask CuraLink" through VoiceOS (local bridge)

While VoiceOS runs this app, it also listens on `http://127.0.0.1:4777` (this Mac only, CuraLink's
own website origins only):

- The website's **Ask CuraLink** panel sends requests here, so they take the same path as speaking
  to VoiceOS: OpenAI understanding, ElevenLabs voice on the Mac, and the page moves itself.
- Requests spoken to VoiceOS update the CuraLink tab that is already open instead of opening a new one.
- Without the app (phones, other computers), the website works on its own as before.

Turn it off with `CURALINK_BRIDGE=off`; change the port with `CURALINK_BRIDGE_PORT` (the website
expects 4777).
