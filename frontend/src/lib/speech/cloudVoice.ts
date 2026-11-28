// Natural read-aloud voice (ElevenLabs, supports Tamil) through our /api/tts Vercel function.
// Returns null whenever it can't be used (no function, no key, offline, quota used up), and
// useSpeechPlayback then falls back to the browser's own voice.
// Only fictional demo text should be spoken: it is sent to ElevenLabs.

const cache = new Map<string, string>(); // text -> audio URL, so repeats don't cost credits again
let unavailable = false;

export const cloudVoiceAvailable = () => !unavailable && typeof Audio !== "undefined";

/** eleven_multilingual_v2 has no Punjabi, Urdu or Cantonese: those use the browser's own voice. */
export const cloudSupports = (locale: string) => !/^(pa|ur|zh-HK|yue)\b/i.test(locale);

export async function cloudSpeechUrl(text: string): Promise<string | null> {
  const cached = cache.get(text);
  if (cached) return cached;
  if (!cloudVoiceAvailable()) return null;
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok || !res.headers.get("content-type")?.includes("audio")) {
      // Not deployed or not configured: stop asking. Other errors may be temporary.
      if (res.status === 404 || res.status === 503) unavailable = true;
      return null;
    }
    const url = URL.createObjectURL(await res.blob());
    cache.set(text, url);
    return url;
  } catch {
    return null;
  }
}
