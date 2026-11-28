// Fictional discharge follow-up data and appointment requests for the VoiceOS demo.
// Mirrors frontend/src/features/voice/fixtures.ts until both read from Supabase.
// DRAFT TRANSLATIONS: French and Tamil text are unreviewed and must be approved before the demo.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { ROOT } from './runtime'

export type Lang = 'ta' | 'en' | 'fr'
export const LOCALE: Record<Lang, string> = { en: 'en-CA', fr: 'fr-CA', ta: 'ta-IN' }

export const patient = { name: 'Margaret Wilson', preferredLanguage: 'ta' as Lang }

export const clinician = {
  id: 'dr-chen',
  name: 'Dr. Sarah Chen',
  clinic: 'Maple Health Family Medicine Clinic',
  timeZone: 'America/Toronto',
}

type Text = Partial<Record<Lang, string>>
export type SectionId = 'follow-up' | 'medications' | 'warning-signs'

export const sections: Record<SectionId, { title: Text; body: Text }> = {
  'follow-up': {
    title: { en: 'Follow-up appointment', fr: 'Rendez-vous de suivi', ta: 'பின்தொடர் சந்திப்பு' },
    body: {
      en: 'See Dr. Sarah Chen at Maple Health Family Medicine Clinic within 7 days of leaving hospital. Bring your medicine list and this discharge summary. Weigh yourself every morning and write it down.',
      fr: 'Consultez la Dre Sarah Chen à la clinique de médecine familiale Maple Health dans les 7 jours suivant votre sortie de l’hôpital. Apportez votre liste de médicaments et ce résumé de sortie. Pesez-vous chaque matin et notez votre poids.',
      ta: 'மருத்துவமனையிலிருந்து வெளியேறிய 7 நாட்களுக்குள் Maple Health குடும்ப மருத்துவ கிளினிக்கில் டாக்டர் சாரா சென் அவர்களைச் சந்திக்கவும். உங்கள் மருந்துப் பட்டியலையும் இந்த வெளியேற்றச் சுருக்கத்தையும் கொண்டு வாருங்கள். ஒவ்வொரு காலையிலும் உங்கள் எடையைப் பார்த்து அதை எழுதி வையுங்கள்.',
    },
  },
  medications: {
    title: { en: 'Your medicines', fr: 'Vos médicaments', ta: 'உங்கள் மருந்துகள்' },
    body: {
      en: 'Take furosemide 20 mg every morning. Take ramipril 5 mg once a day. Do not double a dose if you miss one. Ask your pharmacist instead.',
      fr: 'Prenez 20 mg de furosémide chaque matin. Prenez 5 mg de ramipril une fois par jour. Ne doublez pas la dose si vous en oubliez une. Demandez plutôt conseil à votre pharmacien.',
      ta: 'ஒவ்வொரு காலையிலும் ஃபுரோசெமைடு 20 மி.கி. எடுத்துக்கொள்ளுங்கள். ராமிப்ரில் 5 மி.கி. தினமும் ஒரு முறை எடுத்துக்கொள்ளுங்கள். ஒரு வேளை மருந்தைத் தவறவிட்டால் இரட்டிப்பாக எடுக்க வேண்டாம். அதற்குப் பதிலாக உங்கள் மருந்தாளுநரிடம் கேளுங்கள்.',
    },
  },
  // English only on purpose: shows the safe fallback when no reviewed translation exists.
  'warning-signs': {
    title: { en: 'When to get help' },
    body: {
      en: 'Call 911 for chest pain, severe shortness of breath, or fainting. Call your care team if you gain more than 1 kg in a day.',
    },
  },
}

export const slots = [
  { id: 'slot-1', start: '2026-12-02T15:30:00Z' },
  { id: 'slot-2', start: '2026-12-03T19:00:00Z' },
] as const

export const phrases: Record<Lang, { notReviewed: (title: string) => string; sent: string; taken: string; already: string }> = {
  en: {
    notReviewed: (t) => `“${t}” has not been reviewed in your language yet. Here is the English version.`,
    sent: 'Your request was sent.',
    taken: 'Sorry, that time is no longer available.',
    already: 'You already have a request for this appointment.',
  },
  fr: {
    notReviewed: (t) => `La section « ${t} » n’a pas encore été révisée en français. Voici la version anglaise.`,
    sent: 'Votre demande a été envoyée.',
    taken: 'Désolé, cette heure n’est plus disponible.',
    already: 'Vous avez déjà une demande pour ce rendez-vous.',
  },
  ta: {
    notReviewed: (t) => `“${t}” இன்னும் தமிழில் சரிபார்க்கப்படவில்லை. இதோ ஆங்கிலப் பதிப்பு.`,
    sent: 'உங்கள் கோரிக்கை அனுப்பப்பட்டது.',
    taken: 'மன்னிக்கவும், அந்த நேரம் இப்போது கிடைக்கவில்லை.',
    already: 'இந்தச் சந்திப்புக்கு நீங்கள் ஏற்கனவே கோரிக்கை அனுப்பியுள்ளீர்கள்.',
  },
}

/** Full ("Wednesday, December 2, 2026 at 10:30 a.m. Eastern Standard Time") or short date and time. */
export function formatWhen(start: string, lang: Lang, short = false, timeZone: string = clinician.timeZone): string {
  return new Intl.DateTimeFormat(LOCALE[lang], {
    weekday: short ? 'short' : 'long',
    year: short ? undefined : 'numeric',
    month: short ? 'short' : 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
    timeZoneName: short ? 'short' : 'long',
  }).format(new Date(start))
}

// Appointment requests. A local file until the Supabase backend exists.
export type AppointmentRequest = {
  id: string
  slot_id: string
  clinician_id: string
  start: string
  time_zone: string
  language: Lang
  requested_at: string
}

const file = process.env.CURALINK_REQUESTS_FILE || join(ROOT, 'data', 'appointment-requests.json')

export function listRequests(): AppointmentRequest[] {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
}

export const isTaken = (slotId: string) => listRequests().some((r) => r.slot_id === slotId)

export function saveRequest(slotId: string, language: Lang): AppointmentRequest {
  const slot = slots.find((s) => s.id === slotId)
  if (!slot) throw new Error(`Unknown slot ${slotId}`)
  const request: AppointmentRequest = {
    id: crypto.randomUUID(),
    slot_id: slot.id,
    clinician_id: clinician.id,
    start: slot.start,
    time_zone: clinician.timeZone,
    language,
    requested_at: new Date().toISOString(),
  }
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(`${file}.tmp`, JSON.stringify([...listRequests(), request], null, 2))
  renameSync(`${file}.tmp`, file)
  return request
}
