// Vercel Function: POST /api/tts { text, rate? } -> audio/mpeg from ElevenLabs.
//
// Keeps the ElevenLabs key on the server. Set ELEVENLABS_API_KEY (and optionally
// ELEVENLABS_VOICE_ID) in Vercel > Settings > Environment Variables. Never give it a VITE_ prefix:
// VITE_ variables are bundled into the public website.
//
// Without the key this returns 503 and the website falls back to the browser's own voice.
// Only fictional text should be sent: it is forwarded to ElevenLabs.

const MAX_CHARS = 1200;
const DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"; // ElevenLabs premade voice from their quickstart

const error = (status: number, message: string) =>
  new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json" },
  });

/**
 * Backup voice when ElevenLabs is missing, out of credits or down: OpenAI text to speech, which
 * also speaks Tamil. Uses OPENAI_API_KEY (optionally OPENAI_TTS_MODEL / OPENAI_TTS_VOICE).
 */
async function openAIVoice(text: string, speed: number): Promise<Response | null> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.OPENAI_TTS_MODEL?.trim() || "gpt-4o-mini-tts",
        voice: process.env.OPENAI_TTS_VOICE?.trim() || "coral",
        input: text,
        instructions:
          "Speak clearly, warmly and a little slowly, like a nurse, in the language the text is written in, with native pronunciation.",
        response_format: "mp3",
        speed,
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    return new Response(res.body, {
      headers: { "content-type": "audio/mpeg", "cache-control": "no-store", "x-voice": "openai" },
    });
  } catch {
    return null;
  }
}

export async function POST(request: Request): Promise<Response> {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key && !process.env.OPENAI_API_KEY?.trim())
    return error(503, "Text to speech is not configured.");

  // Light protection against other sites spending our credits. Not a security boundary.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return error(403, "Forbidden.");

  let body: { text?: unknown; rate?: unknown };
  try {
    body = await request.json();
  } catch {
    return error(400, "Send JSON: { text, rate }.");
  }
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return error(400, "text is required.");
  if (text.length > MAX_CHARS) return error(413, `text must be at most ${MAX_CHARS} characters.`);
  const speed = Math.min(1.2, Math.max(0.7, Number(body.rate) || 1));

  if (!key) return (await openAIVoice(text, speed)) ?? error(502, "Text to speech failed.");

  const voice = process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;
  let upstream: Response;
  try {
    upstream = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`,
      {
        method: "POST",
        headers: { "xi-api-key": key, "content-type": "application/json", accept: "audio/mpeg" },
        body: JSON.stringify({
          text,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.5, similarity_boost: 0.75, speed },
        }),
        signal: AbortSignal.timeout(15000),
      },
    );
  } catch {
    return (await openAIVoice(text, speed)) ?? error(504, "Text to speech timed out.");
  }
  // Out of credits (401 quota_exceeded), rate limited or down: try the backup voice.
  if (!upstream.ok)
    return (
      (await openAIVoice(text, speed)) ?? error(502, `Text to speech failed (${upstream.status}).`)
    );
  return new Response(upstream.body, {
    headers: { "content-type": "audio/mpeg", "cache-control": "no-store" },
  });
}
