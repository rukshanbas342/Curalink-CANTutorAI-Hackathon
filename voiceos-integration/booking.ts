// The two appointment tools when requests go to Supabase. Server messages stay honest: "sent" only
// after the database returns the request.
import { speak } from './audio'
import { BackendError, loadFollowUp, requestSlot, type Appointment } from './backend'
import { formatWhen, phrases, type Lang } from './followup'
import { notConfirmed, reply } from './reply'
import { confirmAction } from './runtime'

const when = (start: string, timeZone: string, lang: Lang, short = false) => formatWhen(start, lang, short, timeZone)

function failed(error: unknown, sending: boolean) {
  const { code, message } = error instanceof BackendError ? error : new BackendError('error', (error as Error).message)
  // A request that may have reached the database must not be reported as "not sent".
  const unsure = sending && code === 'unreachable'
  console.error(`Supabase: ${code}: ${message}`)
  return reply(
    {
      sent: unsure ? 'unknown' : false,
      reason: code,
      detail: message,
      agent_rules: unsure
        ? 'The connection dropped while sending, so it is unknown whether the clinic received the request. Say that, and ask the patient to check the times again or call the clinic.'
        : 'Nothing was sent. Tell the patient the appointment system could not do this and to call the clinic. Do not invent times.',
    },
    [
      { type: 'header', title: unsure ? 'Not sure it was sent' : 'Not sent', icon: 'x' },
      { type: 'badges', items: [{ text: unsure ? 'Check with the clinic' : 'Appointment system problem', tone: 'bad' }] },
    ],
  )
}

async function alreadyRequested(active: Appointment, lang: Lang) {
  await speak(phrases[lang].already, lang)
  return reply(
    {
      sent: false,
      reason: 'already_requested',
      existing_request: { status: active.status, when: when(active.slotStart, active.timeZone, lang) },
      tell_patient: phrases[lang].already,
      agent_rules: 'Nothing new was sent. Tell the patient about their existing request. Say it is confirmed only if status is "confirmed".',
    },
    [
      { type: 'header', title: 'Already requested', icon: 'calendar' },
      {
        type: 'keyValue',
        pairs: [
          ['When', when(active.slotStart, active.timeZone, lang, true).slice(0, 64)],
          ['Status', active.status],
        ],
      },
    ],
  )
}

export async function listSupabaseSlots(lang: Lang) {
  try {
    const { clinician, slots, active } = await loadFollowUp()
    if (active) return alreadyRequested(active, lang)
    return reply(
      {
        clinician: clinician.name,
        clinic: clinician.clinic,
        time_zone: clinician.timeZone,
        slots: slots.map((s, i) => ({ option: i + 1, slot_id: s.id, when: when(s.start, s.timeZone, lang), available: true })),
        agent_rules: slots.length
          ? 'Read the available times to the patient with their option numbers, in their language. When the patient picks one, call request_appointment with that slot_id. Never choose a time for them.'
          : 'No times are available. Ask the patient to call the clinic.',
      },
      [
        { type: 'header', title: clinician.name, icon: 'calendar', trailing: 'Live' },
        slots.length
          ? {
              type: 'list',
              rows: slots.slice(0, 6).map((s, i) => ({
                title: `${i + 1}. ${when(s.start, s.timeZone, lang, true)}`.slice(0, 60),
                subtitle: clinician.clinic,
              })),
            }
          : { type: 'badges', items: [{ text: 'No times available', tone: 'neutral' }] },
      ],
    )
  } catch (error) {
    return failed(error, false)
  }
}

export async function requestSupabaseSlot(slotId: string, lang: Lang) {
  let sending = false
  try {
    const { sectionId, clinician, slots, active } = await loadFollowUp()
    if (active) return alreadyRequested(active, lang)
    const slot = slots.find((s) => s.id === slotId)
    if (!slot) throw new BackendError('slot_unavailable', 'That time is not available. List the times again.')
    const approved = await confirmAction(
      'CuraLink: request this appointment?',
      `${clinician.name}\n${clinician.clinic}\n${when(slot.start, slot.timeZone, lang)}\n${slot.timeZone}\n\nSends a request only. The clinic confirms the appointment.`,
      'Send request',
    )
    if (!approved) return notConfirmed()
    sending = true
    const saved = await requestSlot(sectionId, slot.id, lang)
    if (saved.status !== 'pending' && saved.status !== 'confirmed')
      throw new BackendError('invalid_state', `The request is ${saved.status}.`)
    const audio = await speak(phrases[lang].sent, lang)
    return reply(
      {
        sent: true,
        request_id: saved.id,
        status: saved.status,
        clinician: clinician.name,
        clinic: clinician.clinic,
        when: when(slot.start, slot.timeZone, lang),
        time_zone: slot.timeZone,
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
            ['When', when(slot.start, slot.timeZone, lang, true).slice(0, 64)],
            ['Time zone', slot.timeZone],
          ],
        },
      ],
    )
  } catch (error) {
    if (error instanceof BackendError && error.code === 'slot_unavailable') await speak(phrases[lang].taken, lang)
    return failed(error, sending)
  }
}
