// Stand-in for the CuraLink backend. When the Express API exists, replace
// saveCheckIn and listAlerts with HTTP calls and move the rules server-side.
import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { PatientId } from './mock'
import { ROOT } from './runtime'

export type Adherence = 'taken' | 'missed' | 'unsure'
export type Answer = 'yes' | 'no' | 'unsure'

export type CheckInInput = {
  patient_id: PatientId
  adherence: Adherence
  dizziness: Answer
  chest_pain_or_breathing: Answer
  patient_words: string
  english_summary: string
}

export type Priority = 'urgent' | 'review' | 'none'

export type CheckIn = CheckInInput & {
  id: string
  timestamp: string
  priority: Priority
  reasons: string[]
}

const file = process.env.CURALINK_DATA_FILE || join(ROOT, 'data', 'checkins.json')

// DEMO RULES: placeholders until the medical science teammate approves them.
// Rules read only the structured answers, never the AI-written summary.
export function applyRules(c: CheckInInput): { priority: Priority; reasons: string[] } {
  const urgent: string[] = []
  const review: string[] = []
  if (c.chest_pain_or_breathing === 'yes') urgent.push('Chest pain or trouble breathing reported')
  if (c.chest_pain_or_breathing === 'unsure') review.push('Unsure about chest pain or breathing')
  if (c.dizziness !== 'no') review.push(c.dizziness === 'yes' ? 'Dizziness reported' : 'Unsure about dizziness')
  if (c.adherence !== 'taken') review.push(c.adherence === 'missed' ? 'Medication missed' : 'Unsure if medication was taken')
  const priority = urgent.length ? 'urgent' : review.length ? 'review' : 'none'
  return { priority, reasons: [...urgent, ...review] }
}

function readAll(): CheckIn[] {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : []
}

export function saveCheckIn(input: CheckInInput): CheckIn {
  const record: CheckIn = {
    ...input,
    ...applyRules(input),
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  }
  const all = [...readAll(), record]
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(`${file}.tmp`, JSON.stringify(all, null, 2))
  renameSync(`${file}.tmp`, file)
  return record
}

export function listAlerts(): CheckIn[] {
  const rank = { urgent: 0, review: 1, none: 2 }
  return readAll()
    .filter((c) => c.priority !== 'none')
    .sort((a, b) => rank[a.priority] - rank[b.priority] || b.timestamp.localeCompare(a.timestamp))
}
