// Read-only: signs in as the demo patient and shows what VoiceOS would offer. Sends nothing.
// Run: bun run check:backend
import { execFileSync } from 'node:child_process'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { join } from 'node:path'

execFileSync(process.execPath, ['run', 'build:custom'], { cwd: import.meta.dir, stdio: 'ignore' })
const client = new Client({ name: 'check-backend', version: '1.0.0' })
await client.connect(
  new StdioClientTransport({
    command: 'node',
    args: [join(import.meta.dir, 'dist', 'server.mjs')],
    env: { PATH: process.env.PATH!, CURALINK_AUDIO: 'off' },
  }),
)
try {
  const res: any = await client.callTool({ name: 'list_appointment_slots', arguments: { language: 'en' } })
  const { _voiceos_glance, agent_rules, ...out } = JSON.parse(res.content[0].text)
  if (out.slots?.some((s: any) => s.slot_id.startsWith('slot-')))
    console.log('Still in LOCAL demo mode: add CURALINK_PATIENT_PASSWORD to voiceos-integration/.env.local')
  else console.log('Supabase answered:\n' + JSON.stringify(out, null, 2))
} finally {
  await client.close()
}
