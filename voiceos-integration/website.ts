// "ask_curalink": VoiceOS drives the CuraLink website.
//
// 1. Works out what the patient asked with the SAME brain as the website's Ask CuraLink panel:
//    the site's /api/intent (OpenAI, server side), falling back to the site's own keyword rules.
// 2. Reads the answer aloud on the Mac from the SAME documents the website shows
//    (frontend/src/data/documents.ts). VoiceOS speaks it, because browsers block a freshly opened
//    tab from playing sound.
// 3. Opens the website on the matching page, labelled "via VoiceOS", so the patient can follow along.
import { execFile } from 'node:child_process'
import { medicalDocuments } from '../frontend/src/data/documents'
import { parseIntent } from '../frontend/src/lib/voice-os/intents'
import type { VoiceIntent } from '../frontend/src/lib/voice-os/types'
import { speak } from './audio'
import { patient } from './followup'
import { pushToWebsite } from './bridge'

export const SITE_LANGUAGES = ['en', 'fr', 'es', 'pa', 'hi', 'ta'] as const
export type SiteLanguage = (typeof SITE_LANGUAGES)[number]

const LIVE_SITE = 'https://curalink.runs-on.dev'
const LOCAL_SITE = 'http://localhost:8443'

/** CURALINK_SITE_URL, else the local dev server when it is running, else the live site. */
export async function siteUrl(): Promise<string> {
  const set = process.env.CURALINK_SITE_URL?.trim()
  if (set) return set.replace(/\/$/, '')
  try {
    await fetch(LOCAL_SITE, { signal: AbortSignal.timeout(400) })
    return LOCAL_SITE
  } catch {
    return LIVE_SITE
  }
}

async function understand(
  site: string,
  request: string,
): Promise<{ intent: VoiceIntent; by: 'openai' | 'keywords'; spoken?: string }> {
  const local = parseIntent(request)
  if (local.type === 'emergency') return { intent: local, by: 'keywords' } // safety first, no network
  try {
    const res = await fetch(`${site}/api/intent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: request }),
      signal: AbortSignal.timeout(8000),
    })
    if (res.ok) {
      const { intent, spoken } = (await res.json()) as { intent: VoiceIntent; spoken?: string }
      if (intent.type !== 'unknown') return { intent, by: 'openai', spoken }
    }
  } catch {
    /* Fall back to the keyword rules below. */
  }
  return { intent: local, by: 'keywords' }
}

function openSite(site: string, params: Record<string, string | undefined>) {
  const query = new URLSearchParams({ voiceos: '1' })
  for (const [k, v] of Object.entries(params)) if (v) query.set(k, v)
  const url = `${site}/?${query}`
  if (process.env.CURALINK_OPEN === 'print') return url // tests: report the link, open nothing
  // A CuraLink tab is open and listening: update it instead of opening a new one.
  if (pushToWebsite(Object.fromEntries(query))) return 'open tab'
  if (process.env.CURALINK_OPEN === 'off' || process.platform !== 'darwin') return null
  execFile('/usr/bin/open', [url], () => {})
  return url
}

const isSiteLanguage = (code: unknown): code is SiteLanguage =>
  typeof code === 'string' && (SITE_LANGUAGES as readonly string[]).includes(code)

export type AskResult = {
  intent: string
  /** The full intent, so the website can describe it in its own words. */
  detail: VoiceIntent
  /** Language the request was spoken in, if known. */
  spoken?: string
  understood_by: 'openai' | 'keywords'
  opened?: string | null
  text_to_show?: string
  language_read?: string
  audio?: string
  tell_patient?: string
  title: string
  agent_rules: string
}

export async function askCuraLink(request: string, language?: SiteLanguage, from: 'voiceos' | 'website' = 'voiceos'): Promise<AskResult> {
  const site = await siteUrl()
  const { intent, by, spoken } = await understand(site, request)
  // An explicit choice wins; otherwise answer in the language spoken; otherwise the saved one.
  const lang: SiteLanguage =
    language ?? (isSiteLanguage(spoken) ? spoken : (patient.preferredLanguage as SiteLanguage))
  const base = { intent: intent.type, detail: intent, understood_by: by, spoken }
  const open = (params: Record<string, string | undefined>) => openSite(site, { q: request, from, ...params })

  switch (intent.type) {
    case 'emergency': {
      const text =
        'This sounds urgent. If you have chest pain, severe trouble breathing or feel faint, call 911 now. CuraLink cannot contact emergency services.'
      const audio = await speak(text, 'en')
      return {
        ...base,
        title: 'Call 911',
        audio: audio.audio,
        tell_patient: text,
        agent_rules: 'Tell the patient to call 911 now. Do not give medical advice or open anything else.',
      }
    }
    case 'read_document': {
      const kind = intent.document === 'medication' ? 'medication' : 'discharge'
      const doc = medicalDocuments.find((d) => d.kind === kind)!
      const wanted = isSiteLanguage(intent.language) ? intent.language : lang
      const read = doc.content[wanted] ? wanted : 'en'
      const content = doc.content[read]!
      const sections = intent.section ? content.sections.filter((s) => s.id === intent.section) : content.sections
      const chosen = sections.length ? sections : content.sections
      const text = chosen.map((s) => `${s.heading}. ${s.body}`).join('\n')
      const opened = open({ view: 'documents', doc: doc.id, lang: read, section: chosen.length === 1 ? chosen[0].id : undefined })
      const audio = await speak(text, read as never)
      const speaking = audio.audio !== 'none'
      return {
        ...base,
        title: chosen.length === 1 ? chosen[0].heading : content.title,
        opened,
        // Only hand the text to VoiceOS when CuraLink can't speak it: otherwise the agent's own
        // (English) voice reads the Tamil text over the ElevenLabs voice.
        ...(speaking ? {} : { text_to_show: text }),
        language_read: read,
        audio: audio.audio,
        tell_patient: read !== wanted ? 'This is not translated into your language yet, so it is in English.' : undefined,
        agent_rules: speaking
          ? 'CuraLink is already reading this aloud in its own voice and showing it on the website. Stay silent: do not read, translate or summarise it. Only if tell_patient is set, say that one sentence.'
          : 'CuraLink could not play audio. Tell the patient it is shown on the website. Never translate, summarise or add medical advice.',
      }
    }
    case 'not_covered': {
      const text = "Your documents don't answer that, so CuraLink won't guess. Please ask your pharmacist or care team. If it's urgent, call 911."
      return {
        ...base,
        title: 'Not in your documents',
        tell_patient: text,
        agent_rules: 'Tell the patient exactly this, in their language: ' + text + ' Do not answer the question yourself.',
      }
    }
    case 'find_doctor': {
      const opened = open({ view: 'appointments', tab: 'find', langs: intent.languages.join(',') || undefined })
      return { ...base, title: 'Find a doctor', opened, agent_rules: 'Tell the patient the doctor list is open on the website.' }
    }
    case 'book_follow_up':
      return {
        ...base,
        title: 'Book a follow-up',
        opened: open({ view: 'appointments', tab: intent.doctor ? 'find' : 'mine', doctor: intent.doctor }),
        agent_rules: 'Call list_appointment_slots to offer times, then request_appointment once the patient picks one.',
      }
    case 'next_appointment':
      return {
        ...base,
        title: 'Your appointments',
        opened: open({ view: 'appointments', tab: 'mine' }),
        agent_rules: 'Tell the patient their appointments are open on the website. Do not invent dates.',
      }
    case 'open_documents':
      return { ...base, title: 'Your documents', opened: open({ view: 'documents' }), agent_rules: 'Say the documents are open.' }
    case 'set_speaking_language':
    case 'switch_language': {
      const code = intent.language
      return {
        ...base,
        title: 'Language',
        opened: open(intent.type === 'switch_language' ? { ui: code } : { speak: code }),
        agent_rules: `From now on, speak with the patient in language code ${code}, and pass language="${code}" to CuraLink tools.`,
      }
    }
    default:
      return {
        ...base,
        title: 'Not sure',
        agent_rules:
          'CuraLink did not understand. Offer: reading discharge instructions or next steps, medicines, appointments, or finding a doctor.',
      }
  }
}
