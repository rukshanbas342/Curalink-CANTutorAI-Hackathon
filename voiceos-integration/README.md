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

## Voice test (hold option + control)
| Language | Say |
|---|---|
| English | "Start a CuraLink check-in for patient A" |
| French | "Commence le suivi CuraLink du patient B" |
| Tamil | "CuraLink நோயாளி C க்கான பரிசோதனையைத் தொடங்கு" |

Then answer the three questions in one sentence, for example "I took it, I feel
dizzy, no chest pain", review the confirmation card, and save. Finally ask
"Who needs review today?"

Saved check-ins are in `data/checkins.json`. Delete it to reset the demo.

## Before presenting
- French and Tamil text needs review by a fluent speaker.
- Flag rules in `store.ts` need clinical approval.
- Confirmation card labels are English only.
- `store.ts` is a local stand-in until the backend exists.
