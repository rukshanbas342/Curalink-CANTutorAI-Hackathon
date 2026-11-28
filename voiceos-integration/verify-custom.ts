// Smoke test for the Node build used by Apps > Custom > Create. Run: bun run verify:custom
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const dir = mkdtempSync(join(tmpdir(), 'curalink-custom-'))
async function run(confirm: 'approve' | 'deny', check: (call: (name: string, args: object) => Promise<any>, client: Client) => Promise<void>) {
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
        CURALINK_TEST_CONFIRM: confirm,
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
    assert.equal(tools.length, 6)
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
  console.log('Custom build checks passed.')
} finally {
  rmSync(dir, { recursive: true, force: true })
}
