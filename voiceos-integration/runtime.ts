// Where the integration is running from, under VoiceOS's bundled Bun or as a Node build.
//
// "Standalone" means the Node build (dist/server.mjs) added through Apps > Custom > Create with a
// launch command. VoiceOS then ignores voiceos.integration.json, so there is no settings screen and
// no confirmation card: this file supplies both.
import { execFile } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
export const standalone = basename(here) === 'dist'
/** The voiceos-integration folder, where local demo data is saved. */
export const ROOT = standalone ? dirname(here) : here

/** Standalone only: take the ElevenLabs settings from the repo's git-ignored frontend/.env.local. */
export function loadLocalKeys() {
  const file = join(ROOT, '..', 'frontend', '.env.local')
  if (!standalone || !existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const match = line.match(/^\s*(ELEVENLABS_API_KEY|ELEVENLABS_VOICE_ID)\s*=\s*(.*?)\s*$/)
    if (match && match[2] && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^["']|["']$/g, '')
  }
}

/**
 * Standalone only: asks the person to approve an action in a macOS dialog. Resolves false on
 * Cancel, no answer within 25 seconds, or any error, so nothing is sent without a click.
 * Under a normal install VoiceOS shows its own confirmation card before the tool runs.
 */
export function confirmAction(title: string, message: string, button: string): Promise<boolean> {
  if (!standalone) return Promise.resolve(true)
  const test = process.env.CURALINK_TEST_CONFIRM
  if (test) return Promise.resolve(test === 'approve') // automated tests only
  const script = `on run argv
    activate
    set r to display dialog (item 2 of argv) with title (item 1 of argv) buttons {"Cancel", item 3 of argv} default button "Cancel" giving up after 25
    if gave up of r then return "timeout"
    return button returned of r
  end run`
  return new Promise((resolve) => {
    execFile('/usr/bin/osascript', ['-e', script, title, message, button], { timeout: 28000 }, (error, stdout) =>
      resolve(!error && stdout.trim() === button),
    )
  })
}
