// Vercel Function: speech to text for "Ask CuraLink" in any language, including Tamil and English
// mixed in one sentence (the browser's recogniser only listens for one language at a time).
//
//   GET  /api/transcribe            -> { configured }   the page checks before recording
//   POST /api/transcribe  <audio>   -> { text }         raw audio body (audio/webm, audio/mp4, ...)
//
// Uses OPENAI_API_KEY (optionally OPENAI_TRANSCRIBE_MODEL). Only the recording of the request is
// sent to OpenAI; use fictional demo content.

const MAX_BYTES = 3_000_000;
const DEFAULT_MODEL = "gpt-4o-mini-transcribe";

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export function GET(): Response {
  return json(200, { configured: Boolean(process.env.OPENAI_API_KEY?.trim()) });
}

export async function POST(request: Request): Promise<Response> {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return json(503, { error: "Speech recognition is not configured." });

  // Light protection against other sites spending our credits. Not a security boundary.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return json(403, { error: "Forbidden." });

  const type = (request.headers.get("content-type") || "").split(";")[0].trim();
  if (!type.startsWith("audio/")) return json(415, { error: "Send the recording as audio/*." });
  const audio = await request.arrayBuffer();
  if (!audio.byteLength) return json(400, { error: "Empty recording." });
  if (audio.byteLength > MAX_BYTES) return json(413, { error: "Recording is too long." });

  const EXTENSIONS: Record<string, string> = {
    "audio/mp4": "mp4",
    "audio/x-m4a": "m4a",
    "audio/mpeg": "mp3",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/x-wav": "wav",
  };
  const extension = EXTENSIONS[type] ?? "webm";
  const form = new FormData();
  form.append("file", new Blob([audio], { type }), `request.${extension}`);
  form.append("model", process.env.OPENAI_TRANSCRIBE_MODEL?.trim() || DEFAULT_MODEL);
  // Hint only: keep each word in the language and script it was spoken in.
  form.append(
    "prompt",
    "A patient talking to a health app. They may speak Tamil, English, French, Spanish, Punjabi or Hindi, or mix Tamil and English. Write Tamil in Tamil script and English in English.",
  );

  let upstream: Response;
  try {
    upstream = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}` },
      body: form,
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    return json(504, { error: "Speech recognition timed out." });
  }
  if (!upstream.ok) return json(502, { error: `Speech recognition failed (${upstream.status}).` });
  const data = (await upstream.json().catch(() => ({}))) as { text?: string };
  return json(200, { text: (data.text ?? "").trim() });
}
