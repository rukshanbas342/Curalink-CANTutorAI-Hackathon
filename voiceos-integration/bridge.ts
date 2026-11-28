// Local bridge between the CuraLink website and the CuraLink app that VoiceOS runs on this Mac.
//
//   GET  /status   {ok}                      the website checks the app is running
//   POST /ask      {text, language?} -> AskResult   website "Ask CuraLink" -> same path as VoiceOS
//   POST /stop                               stop reading aloud
//   GET  /events   server-sent events        VoiceOS requests update the open tab, no new tabs
//
// Listens on 127.0.0.1 only. Requests from other websites are refused (only our site's origins).
// Audio is played by this app (ElevenLabs on the Mac), because a web page has no Tamil voice and
// browsers block sound in pages that weren't clicked.
import { createServer, type ServerResponse } from 'node:http'
import { stopAudio } from './audio'

export const BRIDGE_PORT = Number(process.env.CURALINK_BRIDGE_PORT || 4777)
const ALLOWED = [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/, /^https:\/\/curalink\.runs-on\.dev$/, /^https:\/\/curalink-[a-z0-9-]+\.vercel\.app$/]

const clients = new Set<ServerResponse>()

/** Send navigation to the open CuraLink tab(s). False when no tab is listening. */
export function pushToWebsite(params: Record<string, string | undefined>): boolean {
  if (!clients.size) return false
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v))
  for (const res of clients) res.write(`data: ${JSON.stringify(clean)}\n\n`)
  return true
}

export function startBridge(ask: (text: string, language?: string) => Promise<object>) {
  if (process.env.CURALINK_BRIDGE === 'off') return
  const server = createServer(async (req, res) => {
    const origin = req.headers.origin
    const allowed = !origin || ALLOWED.some((r) => r.test(origin))
    if (!allowed) {
      res.writeHead(403).end()
      return
    }
    if (origin) {
      res.setHeader('access-control-allow-origin', origin)
      res.setHeader('vary', 'origin')
      res.setHeader('access-control-allow-headers', 'content-type')
      res.setHeader('access-control-allow-private-network', 'true')
    }
    if (req.method === 'OPTIONS') return void res.writeHead(204).end()
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (req.method === 'GET' && url.pathname === '/status') {
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ ok: true, app: 'CuraLink for VoiceOS' }))
      return
    }
    if (req.method === 'GET' && url.pathname === '/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' })
      res.write(': connected\n\n')
      clients.add(res)
      const ping = setInterval(() => res.write(': ping\n\n'), 20000)
      req.on('close', () => {
        clearInterval(ping)
        clients.delete(res)
      })
      return
    }
    if (req.method === 'POST' && url.pathname === '/stop') {
      stopAudio()
      res.writeHead(204).end()
      return
    }
    if (req.method === 'POST' && url.pathname === '/ask') {
      let body = ''
      for await (const chunk of req) body += chunk
      try {
        const { text, language } = JSON.parse(body || '{}')
        if (typeof text !== 'string' || !text.trim() || text.length > 500) throw new Error('text')
        const result = await ask(text.trim(), typeof language === 'string' ? language : undefined)
        res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(result))
      } catch {
        res.writeHead(400, { 'content-type': 'application/json' }).end(JSON.stringify({ error: 'Send { text, language? }.' }))
      }
      return
    }
    res.writeHead(404).end()
  })
  // If the port is busy (another CuraLink copy, or one that is shutting down), keep trying
  // every few seconds instead of giving up, so the website always finds this app.
  server.on('error', () => {
    setTimeout(() => server.listen(BRIDGE_PORT, '127.0.0.1'), 3000).unref()
  })
  server.listen(BRIDGE_PORT, '127.0.0.1')
  server.unref()
}
