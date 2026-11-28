// Smoke test: starts the server like VoiceOS does and calls every tool.
// Uses a temporary data file, so demo data is not touched.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { sections } from './followup'
import { applyRules } from './store'
import manifest from './voiceos.integration.json'
import preview from './voiceos.integration.preview.json'

const base = { patient_id: 'A', adherence: 'taken', dizziness: 'no', chest_pain_or_breathing: 'no', patient_words: 'x', english_summary: 'x' } as const
assert.equal(applyRules(base).priority, 'none')
assert.equal(applyRules({ ...base, adherence: 'missed' }).priority, 'review')
assert.equal(applyRules({ ...base, dizziness: 'unsure' }).priority, 'review')
assert.equal(applyRules({ ...base, chest_pain_or_breathing: 'yes', adherence: 'missed' }).priority, 'urgent')

const dir = mkdtempSync(join(tmpdir(), 'curalink-'))
const client = new Client({ name: 'verify', version: '1.0.0' })
try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ['server.ts'],
      cwd: import.meta.dir,
      env: {
        CURALINK_DATA_FILE: join(dir, 'checkins.json'),
        CURALINK_REQUESTS_FILE: join(dir, 'requests.json'),
        CURALINK_AUDIO: 'off',
        CURALINK_OPEN: 'off',
        CURALINK_BRIDGE: 'off',
        CURALINK_SITE_URL: 'http://127.0.0.1:9',
      },
    }),
  )
  const { tools } = await client.listTools()
  assert.deepEqual(tools.map((t) => t.name).sort(), manifest.tools.map((t) => t.name).sort())
  for (const t of manifest.tools) {
    const served = tools.find((s) => s.name === t.name)!
    assert.deepEqual(Object.keys(served.inputSchema.properties ?? {}).sort(), Object.keys(t.inputSchema.properties).sort(), t.name)
    const fixture = preview.tools[t.name as keyof typeof preview.tools]
    const res: any = await client.callTool({ name: t.name, arguments: fixture.args })
    assert.ok(!res.isError, `${t.name}: ${res.content[0].text}`)
    const out = JSON.parse(res.content[0].text)
    assert.equal(out._voiceos_glance.blocks.length, fixture.expectedGlanceBlocks, t.name)
    if (t.name === 'list_alerts') assert.equal(out.total, 1)
    console.log(`ok ${t.name}`)
  }
  // Follow-up: Tamil text is read verbatim, and a taken slot is never re-booked.
  const read: any = await client.callTool({ name: 'read_follow_up', arguments: { language: 'ta' } })
  assert.equal(JSON.parse(read.content[0].text).text, sections['follow-up'].body.ta) // audio off: text is shown
  const fallback: any = await client.callTool({ name: 'read_follow_up', arguments: { section: 'warning-signs', language: 'ta' } })
  const fb = JSON.parse(fallback.content[0].text)
  assert.equal(fb.language_read, 'en')
  assert.ok(fb.not_reviewed_notice)
  const again: any = await client.callTool({ name: 'request_appointment', arguments: { slot_id: 'slot-1' } })
  assert.equal(JSON.parse(again.content[0].text).sent, false, 'a taken slot must not be booked twice')
  const listed: any = await client.callTool({ name: 'list_appointment_slots', arguments: {} })
  assert.deepEqual(JSON.parse(listed.content[0].text).slots.map((s: any) => s.available), [false, true])
  const ask: any = await client.callTool({ name: 'ask_curalink', arguments: { request: 'What are my next steps', language: 'ta' } })
  const asked = JSON.parse(ask.content[0].text)
  assert.equal(asked.intent, 'read_document')
  assert.equal(asked.language_read, 'ta')
  assert.match(asked.text_to_show, /பரிந்துரை/)
  const urgent: any = await client.callTool({ name: 'ask_curalink', arguments: { request: 'I have chest pain' } })
  assert.equal(JSON.parse(urgent.content[0].text).intent, 'emergency')
  console.log('ok follow-up checks')
  const bad: any = await client.callTool({ name: 'submit_checkin', arguments: { patient_id: 'A' } }).catch(() => ({ isError: true }))
  assert.ok(bad.isError, 'incomplete check-in must be rejected')
  console.log('All checks passed.')
} finally {
  await client.close()
  rmSync(dir, { recursive: true, force: true })
}
