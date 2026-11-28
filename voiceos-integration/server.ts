import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { patients, script } from './mock'
import { listAlerts, saveCheckIn } from './store'
import manifest from './voiceos.integration.json'

const server = new McpServer({ name: 'curalink', version: manifest.version })

const meta = (name: string) => {
  const tool = manifest.tools.find((t) => t.name === name)!
  return { title: tool.title, description: tool.description }
}

// Data goes to the agent; the card under _voiceos_glance is shown to the user.
const reply = (data: object, blocks: object[]) => ({
  content: [{ type: 'text' as const, text: JSON.stringify({ ...data, _voiceos_glance: { blocks } }) }],
})

const patientId = z.enum(['A', 'B', 'C'])
const answer = z.enum(['yes', 'no', 'unsure'])

server.registerTool(
  'get_checkin',
  { ...meta('get_checkin'), inputSchema: { patient_id: patientId.optional() } },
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
    inputSchema: {
      patient_id: patientId,
      adherence: z.enum(['taken', 'missed', 'unsure']),
      dizziness: answer,
      chest_pain_or_breathing: answer,
      patient_words: z.string().trim().min(1).max(2000),
      english_summary: z.string().trim().min(1).max(1000),
    },
  },
  async (input) => {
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

await server.connect(new StdioServerTransport())
