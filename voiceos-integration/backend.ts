// Appointment requests in the team's Supabase project, signed in as the fictional demo patient.
// Calls the operations in docs/backend-contract.md with the public key plus that patient's session,
// so the database enforces who may see and book what.
//
// Used only by the Node build, and only when CURALINK_PATIENT_PASSWORD is set. Without it, requests
// are saved to a local file (followup.ts). Once configured, a failure is reported, never silently
// saved locally instead.
import { standalone } from './runtime'
import type { Lang } from './followup'

// Fixed id from supabase/migrations (seed_demo).
const DEMO_DOCUMENT = 'd0000000-0000-4000-8000-000000000001'

export type Slot = { id: string; start: string; timeZone: string }
export type Appointment = { id: string; status: string; sectionId: string; slotStart: string; timeZone: string }

/** `code` is a BookingErrorCode from the contract, or sign_in_failed, unreachable or not_set_up. */
export class BackendError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message)
  }
}

export const usingSupabase = () =>
  standalone && process.env.CURALINK_BACKEND !== 'local' && Boolean(process.env.CURALINK_PATIENT_PASSWORD)

let token: { value: string; expires: number } | null = null

async function send(path: string, body: object, bearer?: string): Promise<{ status: number; data: any }> {
  const url = (process.env.CURALINK_SUPABASE_URL || '').replace(/\/$/, '')
  const key = process.env.CURALINK_SUPABASE_KEY || ''
  if (!url || !key) throw new BackendError('not_set_up', 'The Supabase address or public key is missing from frontend/.env.')
  try {
    const res = await fetch(url + path, {
      method: 'POST',
      headers: { apikey: key, 'content-type': 'application/json', ...(bearer ? { authorization: `Bearer ${bearer}` } : {}) },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    })
    const data = await res.json().catch(() => null)
    if (res.status >= 500) throw new Error(`status ${res.status}`)
    return { status: res.status, data }
  } catch (error) {
    throw new BackendError('unreachable', `Could not reach Supabase (${(error as Error).message}).`)
  }
}

async function session(): Promise<string> {
  if (token && Date.now() < token.expires) return token.value
  const { status, data } = await send('/auth/v1/token?grant_type=password', {
    email: process.env.CURALINK_PATIENT_EMAIL || 'margaret@demo.curalink.test',
    password: process.env.CURALINK_PATIENT_PASSWORD,
  })
  if (status !== 200 || !data?.access_token)
    throw new BackendError('sign_in_failed', 'Supabase rejected the demo patient email or password.')
  token = { value: data.access_token, expires: Date.now() + (Number(data.expires_in ?? 3600) - 60) * 1000 }
  return token.value
}

async function rpc<T>(name: string, args: object): Promise<T> {
  const { status, data } = await send(`/rest/v1/rpc/${name}`, args, await session())
  if (status === 200) return data as T
  if (status === 401) token = null
  throw new BackendError(String(data?.message ?? status), String(data?.details ?? data?.message ?? `Supabase returned ${status}.`))
}

/** The follow-up section, its clinician, open times, and any request the patient already has. */
export async function loadFollowUp() {
  const doc = await rpc<{
    sections: { id: string; kind: string; clinicianId?: string }[]
    clinicians: { id: string; name: string; clinic: string; timeZone: string }[]
  }>('get_discharge_document', { p_document_id: process.env.CURALINK_DOCUMENT_ID || DEMO_DOCUMENT })
  const section = doc.sections.find((s) => s.kind === 'follow-up' && s.clinicianId)
  const clinician = doc.clinicians.find((c) => c.id === section?.clinicianId)
  if (!section || !clinician) throw new BackendError('not_found', 'No follow-up with an assigned clinician in this document.')
  const [slots, mine] = await Promise.all([
    rpc<Slot[]>('list_available_slots', { p_clinician_id: clinician.id }),
    rpc<Appointment[]>('list_my_appointments', {}),
  ])
  const active = mine.find((a) => a.sectionId === section.id && (a.status === 'pending' || a.status === 'confirmed'))
  return { sectionId: section.id, clinician, slots, active }
}

/**
 * Sends one request. A lost connection is retried once with the same idempotency key, so the
 * request cannot be created twice.
 */
export async function requestSlot(sectionId: string, slotId: string, language: Lang): Promise<Appointment> {
  const args = { p_section_id: sectionId, p_slot_id: slotId, p_language: language, p_idempotency_key: crypto.randomUUID() }
  try {
    return await rpc<Appointment>('request_appointment', args)
  } catch (error) {
    if ((error as BackendError).code !== 'unreachable') throw error
    return await rpc<Appointment>('request_appointment', args)
  }
}
