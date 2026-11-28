// Talks to the CuraLink app that VoiceOS runs on this Mac (voiceos-integration/bridge.ts).
// When it is running, "Ask CuraLink" requests go through it: it understands them, reads the answer
// aloud with the natural (ElevenLabs) voice on the Mac, and tells this page where to go.
// When it isn't (phones, judges' laptops), the website works on its own as before.
import type { VoiceIntent } from "./types";

const BRIDGE = "http://127.0.0.1:4777";
let known: boolean | null = null;
let checkedAt = 0;

export async function voiceOSConnected(): Promise<boolean> {
  if (known !== null && Date.now() - checkedAt < 10_000) return known;
  try {
    known = (await fetch(`${BRIDGE}/status`, { signal: AbortSignal.timeout(600) })).ok;
  } catch {
    known = false;
  }
  checkedAt = Date.now();
  return known;
}

/** Hand a request to the VoiceOS app. Null when it isn't reachable. */
export async function askVoiceOS(
  text: string,
  language?: string,
): Promise<{ intent: VoiceIntent; spoken?: string } | null> {
  try {
    const res = await fetch(`${BRIDGE}/ask`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, language }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { detail?: VoiceIntent; spoken?: string };
    return data.detail ? { intent: data.detail, spoken: data.spoken } : null;
  } catch {
    known = false;
    return null;
  }
}

export const stopVoiceOS = () =>
  void fetch(`${BRIDGE}/stop`, { method: "POST" }).catch(() => undefined);

/** Navigation sent by the VoiceOS app (same fields as the ?voiceos=1 link). */
export function subscribeVoiceOS(onMessage: (params: URLSearchParams) => void): () => void {
  if (typeof EventSource === "undefined") return () => {};
  let source: EventSource | null = null;
  let stopped = false;
  const connect = async () => {
    if (stopped || !(await voiceOSConnected())) return;
    source = new EventSource(`${BRIDGE}/events`);
    source.onmessage = (e) => {
      try {
        onMessage(new URLSearchParams(JSON.parse(e.data)));
      } catch {
        /* Ignore malformed messages. */
      }
    };
  };
  void connect();
  // Pick it up if VoiceOS is started after the page.
  const retry = setInterval(() => {
    if (!source || source.readyState === EventSource.CLOSED) {
      source?.close();
      source = null;
      known = null;
      void connect();
    }
  }, 15_000);
  return () => {
    stopped = true;
    clearInterval(retry);
    source?.close();
  };
}
