// Reads text aloud on the Mac.
// 1. ElevenLabs (natural voice, supports Tamil) when ELEVENLABS_API_KEY is set in the integration's
//    settings. The key stays on this Mac in VoiceOS's encrypted settings and is never logged.
// 2. Otherwise the Mac's built-in voice for that language, if installed (macOS has no Tamil voice
//    by default, so Tamil needs ElevenLabs).
// 3. Otherwise no audio; the text is still shown on the card.
// Only fictional text should be sent to ElevenLabs.
import { execFileSync, spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Lang } from './followup'
import { refreshVoiceKeys } from './runtime'

export type AudioSource = 'elevenlabs' | 'openai' | 'mac-voice' | 'none'

// ElevenLabs premade voice used in their quickstart docs; override with ELEVENLABS_VOICE_ID.
const DEFAULT_VOICE_ID = 'JBFqnCBsd6RMkjVDRZzb'
const MAC_VOICES: Record<string, string[]> = {
  en: ['Samantha', 'Daniel', 'Karen'],
  fr: ['Amélie', 'Thomas'],
  ta: ['Vani'],
}

let player: ChildProcess | null = null
let audioDir: string | null = null
let installedVoices: string[] | null = null

export function stopAudio() {
  if (player && player.exitCode === null) player.kill()
  player = null
}

async function elevenLabs(text: string, key: string, slow: boolean): Promise<Buffer> {
  const voice = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID
  const res = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: { stability: 0.5, similarity_boost: 0.75, speed: slow ? 0.8 : 1 },
      }),
      signal: AbortSignal.timeout(15000),
    },
  )
  if (res.status === 401) {
    const body = await res.text()
    throw new Error(
      body.includes('quota_exceeded')
        ? 'ElevenLabs is out of credits for this month.'
        : 'ELEVENLABS_API_KEY was rejected (401). Check the key in Configure.',
    )
  }
  if (!res.ok) throw new Error(`ElevenLabs returned ${res.status}.`)
  return Buffer.from(await res.arrayBuffer())
}

/** Backup natural voice (speaks Tamil too) when ElevenLabs is missing or out of credits. */
async function openAI(text: string, key: string, slow: boolean): Promise<Buffer> {
  const res = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.OPENAI_TTS_MODEL?.trim() || 'gpt-4o-mini-tts',
      voice: process.env.OPENAI_TTS_VOICE?.trim() || 'coral',
      input: text,
      instructions: 'Speak clearly, warmly and a little slowly, like a nurse, in the language the text is written in, with native pronunciation.',
      response_format: 'mp3',
      speed: slow ? 0.85 : 1,
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`OpenAI voice returned ${res.status}.`)
  return Buffer.from(await res.arrayBuffer())
}

function play(mp3: Buffer) {
  audioDir ??= mkdtempSync(join(tmpdir(), 'curalink-audio-'))
  const file = join(audioDir, `speech-${Date.now()}.mp3`)
  writeFileSync(file, mp3)
  player = spawn('/usr/bin/afplay', [file], { stdio: 'ignore' })
}

function macVoice(lang: string): string | null {
  if (!installedVoices) {
    try {
      installedVoices = execFileSync('/usr/bin/say', ['-v', '?'], { encoding: 'utf8', timeout: 5000 })
        .split('\n')
        .map((line) => line.split(/\s{2,}/)[0]?.trim())
        .filter(Boolean)
    } catch {
      installedVoices = []
    }
  }
  return (MAC_VOICES[lang] ?? []).find((v) => installedVoices!.includes(v)) ?? null
}

/** Starts reading `text` aloud and returns as soon as playback begins. */
export async function speak(text: string, lang: Lang | string, slow = false): Promise<{ audio: AudioSource; note?: string }> {
  if (process.env.CURALINK_AUDIO === 'off') return { audio: 'none', note: 'Audio is turned off.' }
  if (process.platform !== 'darwin') return { audio: 'none', note: 'Audio playback needs macOS.' }
  stopAudio()
  refreshVoiceKeys()
  let note: string | undefined
  const key = process.env.ELEVENLABS_API_KEY?.trim()
  if (key) {
    try {
      play(await elevenLabs(text, key, slow))
      return { audio: 'elevenlabs' }
    } catch (error) {
      note = (error as Error).message
      console.error(`ElevenLabs failed, falling back: ${note}`)
    }
  }
  const openAIKey = process.env.OPENAI_API_KEY?.trim()
  if (openAIKey) {
    try {
      play(await openAI(text, openAIKey, slow))
      return { audio: 'openai', note }
    } catch (error) {
      note = (error as Error).message
      console.error(`OpenAI voice failed, falling back: ${note}`)
    }
  }
  const voice = macVoice(lang)
  if (!voice)
    return {
      audio: 'none',
      note: note ?? `No ${lang} voice on this Mac. Add an ElevenLabs API key in the CuraLink integration settings.`,
    }
  player = spawn('/usr/bin/say', ['-v', voice, '-r', slow ? '140' : '185', text], { stdio: 'ignore' })
  return { audio: 'mac-voice', note }
}
