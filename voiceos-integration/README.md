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
