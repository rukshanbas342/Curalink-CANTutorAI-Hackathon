// Calls ask_curalink like VoiceOS does, without opening a browser or playing sound.
// Run: bun check-ask.ts "your request" [language]
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { join } from 'node:path'

const client = new Client({ name: 'check-ask', version: '1.0.0' })
await client.connect(
  new StdioClientTransport({
    command: 'node',
    args: [join(import.meta.dir, 'dist', 'server.mjs')],
    env: { PATH: process.env.PATH!, CURALINK_AUDIO: process.env.CURALINK_AUDIO ?? 'off', CURALINK_OPEN: 'print', CURALINK_BRIDGE: 'off' },
  }),
)
const [request, language] = process.argv.slice(2)
const res: any = await client.callTool({ name: 'ask_curalink', arguments: { request, ...(language ? { language } : {}) } })
const { _voiceos_glance, agent_rules, text_to_show, detail, ...out } = JSON.parse(res.content[0].text)
console.log(JSON.stringify({ ...out, shown: text_to_show?.slice(0, 70) }))
await client.close()
