import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { patients, script } from './mock'
import { listAlerts, saveCheckIn } from './store'
import { speak } from './audio'
import { clinician, formatWhen, isTaken, patient, phrases, saveRequest, sections, slots } from './followup'
import manifest from './voiceos.integration.json'
import { confirmAction, loadLocalKeys } from './runtime'
import { usingSupabase } from './backend'
import { listSupabaseSlots, requestSupabaseSlot } from './booking'
import { notConfirmed, reply } from './reply'
import { askCuraLink, SITE_LANGUAGES } from './website'
import { startBridge } from './bridge'

loadLocalKeys()
startBridge((text, language) =>
  askCuraLink(text, SITE_LANGUAGES.includes(language as never) ? (language as never) : undefined, 'website'),
)

const server = new McpServer({ name: 'curalink', version: manifest.version })

const meta = (name: string) => {
  const tool = manifest.tools.find((t) => t.name === name)!
  return { title: tool.title, description: tool.description }
}

// Attach the manifest's parameter descriptions to a tool's schema, so the agent still gets them
// when VoiceOS connects with a launch command and never reads the manifest.
const describe = <T extends Record<string, z.ZodType>>(tool: string, shape: T): T => {
  const props: Record<string, { description?: string }> =
    manifest.tools.find((t) => t.name === tool)!.inputSchema.properties ?? {}
  return Object.fromEntries(
    Object.entries(shape).map(([key, type]) => [key, props[key]?.description ? type.describe(props[key].description!) : type]),
  ) as T
}

const patientId = z.enum(['A', 'B', 'C'])
const answer = z.enum(['yes', 'no', 'unsure'])

server.registerTool(
  'get_checkin',
  { ...meta('get_checkin'), inputSchema: describe('get_checkin', { patient_id: patientId.optional() }) },
  async ({ patient_id = 'A' }) => {
    const p = patients[patient_id]
    const { questions, emergency } = script[p.language]
    return reply(
      {
        patient_id,
        patient: p.name,
        language: p.language,
        medication: p.medication,
        approved_instructions: p.instructions,
        questions,
        emergency_notice: emergency,
        agent_rules:
          'Ask these questions in the patient language, word for word. Do not add medical advice, diagnose or suggest dose changes. Submit only answers the patient actually gave.',
      },
      [
        { type: 'header', title: p.name, icon: 'heart', trailing: p.language.toUpperCase() },
        { type: 'keyValue', pairs: [['Medication', p.medication], ['Instructions', p.instructions]] },
        { type: 'list', rows: questions.map((q, i) => ({ title: `${i + 1}. ${q}`.slice(0, 60) })) },
      ],
    )
  },
)

server.registerTool(
  'submit_checkin',
  {
    ...meta('submit_checkin'),
    inputSchema: describe('submit_checkin', {
      patient_id: patientId,
      adherence: z.enum(['taken', 'missed', 'unsure']),
      dizziness: answer,
      chest_pain_or_breathing: answer,
      patient_words: z.string().trim().min(1).max(2000),
      english_summary: z.string().trim().min(1).max(1000),
    }),
  },
  async (input) => {
    const approved = await confirmAction(
      'CuraLink: save check-in?',
      `${patients[input.patient_id].name}\nMedication: ${input.adherence}\nDizziness: ${input.dizziness}\nChest pain or breathing: ${input.chest_pain_or_breathing}\nYour words: ${input.patient_words.slice(0, 300)}`,
      'Save check-in',
    )
    if (!approved) return notConfirmed()
    const record = saveCheckIn(input)
    const p = patients[record.patient_id]
    const { saved, emergency } = script[p.language]
    const urgent = record.priority === 'urgent'
    return reply(
      {
        saved: true,
        check_in_id: record.id,
        priority: record.priority,
        reasons: record.reasons,
        tell_patient: urgent ? `${saved} ${emergency}` : saved,
      },
      [
        { type: 'header', title: 'Check-in saved', icon: 'check', trailing: p.name },
        {
          type: 'badges',
          items: [
            {
              text: urgent ? 'Urgent review' : record.priority === 'review' ? 'Needs review' : 'No flags',
              tone: record.priority === 'none' ? 'good' : 'bad',
            },
          ],
        },
        ...(urgent ? [{ type: 'list', rows: [{ title: 'Emergency? Call 911', icon: 'phone' }] }] : []),
      ],
    )
  },
)

server.registerTool('list_alerts', { ...meta('list_alerts'), inputSchema: {} }, async () => {
  const alerts = listAlerts()
  const shown = alerts.slice(0, 6)
  return reply(
    {
      total: alerts.length,
      note: 'english_summary is AI-written and unverified; check patient_words.',
      alerts: shown.map((a) => ({
        patient: patients[a.patient_id].name,
        priority: a.priority,
        reasons: a.reasons,
        english_summary: a.english_summary,
        patient_words: a.patient_words,
        timestamp: a.timestamp,
      })),
    },
    [
      { type: 'header', title: 'Patients to review', icon: 'bolt', trailing: `${alerts.length} flagged` },
      shown.length
        ? {
            type: 'list',
            rows: shown.map((a) => ({
              title: patients[a.patient_id].name,
              subtitle: a.reasons.join('; ').slice(0, 72),
              badge: { text: a.priority === 'urgent' ? 'Urgent' : 'Review', tone: a.priority === 'urgent' ? 'bad' : 'neutral' },
            })),
          }
        : { type: 'badges', items: [{ text: 'No flagged check-ins', tone: 'good' }] },
    ],
  )
})

// ---- Follow-up instructions and appointment requests -------------------------------------

const language = z.enum(['ta', 'en', 'fr'])
const audioLabel = {
  elevenlabs: 'Playing · ElevenLabs',
  openai: 'Playing · OpenAI voice',
  'mac-voice': 'Playing · Mac voice',
  none: 'Text only',
}

server.registerTool(
  'read_follow_up',
  {
    ...meta('read_follow_up'),
    inputSchema: describe('read_follow_up', {
      section: z.enum(['follow-up', 'medications', 'warning-signs']).optional(),
      language: language.optional(),
      slow: z.boolean().optional(),
    }),
  },
  async ({ section = 'follow-up', language: lang = patient.preferredLanguage, slow = false }) => {
    const s = sections[section]
    const own = s.body[lang]
    const text = own ?? s.body.en!
    const readIn = own ? lang : 'en'
    const title = s.title[lang] ?? s.title.en!
    const notice = own ? undefined : phrases[lang].notReviewed(title)
    const audio = await speak(text, readIn, slow)
    return reply(
      {
        section,
        title,
        language_requested: lang,
        language_read: readIn,
        // The text goes to VoiceOS only when CuraLink can't speak it, so the agent's voice never
        // reads it over ours.
        ...(audio.audio === 'none' ? { text } : {}),
        not_reviewed_notice: notice,
        audio: audio.audio,
        audio_note: audio.note,
        agent_rules:
          audio.audio === 'none'
            ? "CuraLink could not play audio. Show the text exactly as given. Never translate, summarise or add medical advice. If not_reviewed_notice is set, tell the patient that notice."
            : 'CuraLink is already reading this aloud in its own voice. Stay silent: do not read, translate or summarise it. Only if not_reviewed_notice is set, say that notice. If the patient then asks to book, call list_appointment_slots.',
      },
      [
        { type: 'header', title: title.slice(0, 60), icon: 'note', trailing: readIn.toUpperCase() },
        {
          type: 'badges',
          items: [
            { text: audioLabel[audio.audio], tone: audio.audio === 'none' ? 'neutral' : 'good' },
            ...(notice ? [{ text: 'English only', tone: 'neutral' }] : []),
          ],
        },
        ...(section === 'follow-up'
          ? [{ type: 'keyValue', pairs: [['Clinician', clinician.name], ['Clinic', clinician.clinic]] }]
          : []),
      ],
    )
  },
)

server.registerTool(
  'list_appointment_slots',
  { ...meta('list_appointment_slots'), inputSchema: describe('list_appointment_slots', { language: language.optional() }) },
  async ({ language: lang = patient.preferredLanguage }) => {
    if (usingSupabase()) return listSupabaseSlots(lang)
    const options = slots.map((s, i) => ({
      option: i + 1,
      slot_id: s.id,
      when: formatWhen(s.start, lang),
      available: !isTaken(s.id),
    }))
    const anyFree = options.some((o) => o.available)
    return reply(
      {
        clinician: clinician.name,
        clinic: clinician.clinic,
        time_zone: clinician.timeZone,
        slots: options,
        agent_rules: anyFree
          ? 'Read the available times to the patient with their option numbers, in their language. When the patient picks one, call request_appointment with that slot_id. Never choose a time for them.'
          : 'No times are available. Ask the patient to call the clinic.',
      },
      [
        { type: 'header', title: clinician.name, icon: 'calendar', trailing: 'Maple Health' },
        {
          type: 'list',
          rows: options.map((o, i) => ({
            title: `${o.option}. ${formatWhen(slots[i].start, lang, true)}`.slice(0, 60),
            subtitle: clinician.clinic,
            ...(o.available ? {} : { badge: { text: 'Taken', tone: 'bad' } }),
          })),
        },
      ],
    )
  },
)

server.registerTool(
  'request_appointment',
  {
    ...meta('request_appointment'),
    inputSchema: describe('request_appointment', { slot_id: z.string().trim().min(1).max(64), language: language.optional() }),
  },
  async ({ slot_id, language: lang = patient.preferredLanguage }) => {
    if (usingSupabase()) return requestSupabaseSlot(slot_id, lang)
    const slot = slots.find((s) => s.id === slot_id)
    if (!slot) throw new Error('Unknown slot_id. Nothing was sent. List the times again.')
    if (isTaken(slot_id)) {
      await speak(phrases[lang].taken, lang)
      return reply(
        {
          sent: false,
          reason: 'unavailable',
          tell_patient: phrases[lang].taken,
          available: slots.filter((s) => !isTaken(s.id)).map((s) => ({ slot_id: s.id, when: formatWhen(s.start, lang) })),
          agent_rules: 'Nothing was sent. Offer the available times and ask the patient to choose again.',
        },
        [
          { type: 'header', title: 'Time no longer available', icon: 'x' },
          { type: 'badges', items: [{ text: 'Not sent', tone: 'bad' }] },
        ],
      )
    }
    const approved = await confirmAction(
      'CuraLink: request this appointment?',
      `${clinician.name}\n${clinician.clinic}\n${formatWhen(slot.start, lang)}\n${clinician.timeZone}\n\nSends a request only. The clinic confirms the appointment.`,
      'Send request',
    )
    if (!approved) return notConfirmed()
    // The slot may have been taken while the dialog was open.
    if (isTaken(slot_id)) throw new Error('That time is no longer available. Nothing was sent. List the times again.')
    const saved = saveRequest(slot_id, lang)
    const audio = await speak(phrases[lang].sent, lang)
    return reply(
      {
        sent: true,
        request_id: saved.id,
        clinician: clinician.name,
        clinic: clinician.clinic,
        when: formatWhen(slot.start, lang),
        time_zone: clinician.timeZone,
        tell_patient: phrases[lang].sent,
        audio: audio.audio,
        agent_rules:
          'Tell the patient only that their request was sent. Do not say the appointment is confirmed: the clinic confirms it.',
      },
      [
        { type: 'header', title: 'Request sent', icon: 'check', trailing: clinician.name },
        {
          type: 'keyValue',
          pairs: [
            ['Clinic', clinician.clinic],
            ['When', formatWhen(slot.start, lang, true).slice(0, 64)],
            ['Time zone', clinician.timeZone],
          ],
        },
      ],
    )
  },
)

server.registerTool(
  'ask_curalink',
  {
    ...meta('ask_curalink'),
    inputSchema: describe('ask_curalink', {
      request: z.string().trim().min(1).max(500),
      language: z.enum(SITE_LANGUAGES).optional(),
    }),
  },
  async ({ request, language }) => {
    const { title, detail, ...result } = await askCuraLink(request, language)
    return reply(result, [
      { type: 'header', title: title.slice(0, 60), icon: 'voice', trailing: 'CuraLink' },
      {
        type: 'badges',
        items: [
          { text: result.understood_by === 'openai' ? 'Understood by OpenAI' : 'Keyword match', tone: 'neutral' },
          ...(result.opened ? [{ text: 'Opened on website', tone: 'good' }] : []),
          ...(result.audio && result.audio !== 'none' ? [{ text: 'Reading aloud', tone: 'good' }] : []),
        ],
      },
    ])
  },
)

await server.connect(new StdioServerTransport())
