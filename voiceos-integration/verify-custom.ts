// Smoke test for the Node build used by Apps > Custom > Create. Run: bun run verify:custom
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

function fakeSupabase() {
  const requests: any[] = []
  let drop = false
  const zone = 'America/Toronto'
  const server = Bun.serve({
    port: 0,
    async fetch(req) {
      const path = new URL(req.url).pathname
      const body: any = await req.json()
      if (path === '/auth/v1/token')
        return body.password === 'test-password'
          ? Response.json({ access_token: 'patient-token', expires_in: 3600 })
          : Response.json({ error: 'invalid_grant' }, { status: 400 })
      if (req.headers.get('authorization') !== 'Bearer patient-token') return new Response('{}', { status: 401 })
      if (path.endsWith('/get_discharge_document'))
        return Response.json({
          sections: [{ id: 'sec', kind: 'follow-up', clinicianId: 'chen' }],
          clinicians: [{ id: 'chen', name: 'Dr. Sarah Chen', clinic: 'Maple Health', timeZone: zone }],
        })
      if (path.endsWith('/list_available_slots'))
        return Response.json(
          ['uuid-1', 'uuid-2']
            .filter((id) => !requests.some((r) => r.slotId === id))
            .map((id) => ({ id, start: '2027-01-05T15:30:00Z', timeZone: zone })),
        )
      if (path.endsWith('/list_my_appointments')) return Response.json(requests)
      let saved = requests.find((r) => r.key === body.p_idempotency_key)
      if (!saved) {
        saved = { id: 'req-1', key: body.p_idempotency_key, status: 'pending', sectionId: body.p_section_id, slotId: body.p_slot_id, slotStart: '2027-01-05T15:30:00Z', timeZone: zone }
        requests.push(saved)
      }
      if (drop) {
        drop = false
        return new Response('lost', { status: 503 })
      }
      return Response.json(saved)
    },
  })
  return { url: `http://localhost:${server.port}`, requests, dropNextReply: () => (drop = true), stop: () => server.stop(true) }
}

const dir = mkdtempSync(join(tmpdir(), 'curalink-custom-'))
async function run(
  confirm: 'approve' | 'deny',
  check: (call: (name: string, args: object) => Promise<any>, client: Client) => Promise<void>,
  // Never the real Supabase project, even if this machine has a demo password saved.
  backend: Record<string, string> = { CURALINK_BACKEND: 'local' },
) {
  const client = new Client({ name: 'verify-custom', version: '1.0.0' })
  await client.connect(
    new StdioClientTransport({
      command: 'node',
      args: [join(import.meta.dir, 'dist', 'server.mjs')],
      cwd: tmpdir(), // VoiceOS may start it from anywhere
      env: {
        PATH: process.env.PATH!,
        CURALINK_DATA_FILE: join(dir, 'checkins.json'),
        CURALINK_REQUESTS_FILE: join(dir, 'requests.json'),
        CURALINK_AUDIO: 'off',
        CURALINK_OPEN: 'off',
        CURALINK_BRIDGE: 'off',
        CURALINK_SITE_URL: 'http://127.0.0.1:9',
        CURALINK_TEST_CONFIRM: confirm,
        ...backend,
      },
    }),
  )
  try {
    await check(async (name, args) => {
      const res: any = await client.callTool({ name, arguments: args as Record<string, unknown> })
      assert.ok(!res.isError, `${name}: ${res.content[0].text}`)
      return JSON.parse(res.content[0].text)
    }, client)
  } finally {
    await client.close()
  }
}

try {
  await run('deny', async (call, client) => {
    const { tools } = await client.listTools()
    assert.equal(tools.length, 7)
    const book = tools.find((t) => t.name === 'request_appointment')!
    assert.match((book.inputSchema.properties as any).slot_id.description, /chose/)
    assert.match((await call('read_follow_up', {})).text, /சாரா/)
    assert.equal((await call('request_appointment', { slot_id: 'slot-1' })).sent, false)
    assert.equal((await call('list_appointment_slots', {})).slots[0].available, true)
    console.log('ok without approval nothing is booked')
  })
  await run('approve', async (call) => {
    assert.equal((await call('request_appointment', { slot_id: 'slot-1' })).sent, true)
    assert.equal((await call('request_appointment', { slot_id: 'slot-1' })).sent, false)
    console.log('ok approved booking is sent once')
  })
  // Supabase mode, against a stand-in that follows docs/backend-contract.md.
  const fake = fakeSupabase()
  const backend = {
    CURALINK_SUPABASE_URL: fake.url,
    CURALINK_SUPABASE_KEY: 'sb_publishable_test',
    CURALINK_PATIENT_PASSWORD: 'test-password',
  }
  try {
    await run('deny', async (call) => {
      assert.equal((await call('list_appointment_slots', { language: 'en' })).slots[0].slot_id, 'uuid-1')
      assert.equal((await call('request_appointment', { slot_id: 'uuid-1' })).reason, 'not_confirmed')
      assert.equal(fake.requests.length, 0)
      console.log('ok supabase: nothing sent without approval')
    }, backend)
    await run('approve', async (call) => {
      assert.equal((await call('request_appointment', { slot_id: 'slot-1' })).sent, false)
      fake.dropNextReply()
      assert.equal((await call('request_appointment', { slot_id: 'uuid-1', language: 'ta' })).sent, true)
      assert.equal(fake.requests.length, 1, 'a retried request is created once')
      assert.equal((await call('request_appointment', { slot_id: 'uuid-2' })).reason, 'already_requested')
      console.log('ok supabase: sent once, even after a lost reply')
    }, backend)
    await run('approve', async (call) => {
      const out = await call('request_appointment', { slot_id: 'uuid-2' })
      assert.deepEqual([out.sent, out.reason], [false, 'sign_in_failed'])
      console.log('ok supabase: bad password is reported, not saved locally')
    }, { ...backend, CURALINK_PATIENT_PASSWORD: 'wrong' })
  } finally {
    fake.stop()
  }
  console.log('Custom build checks passed.')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
