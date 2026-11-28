// "Ask CuraLink" adapter that understands free phrasing in any language through /api/intent
// (OpenAI, server side). Falls back to the on-device keyword matcher when the function is
// missing, not configured, slow or offline. Emergencies are always checked on the device first.
import { parseIntent } from "./intents";
import type { VoiceIntent, VoiceOSAdapter } from "./types";

let unavailable = false;

export const connectedVoiceOS: VoiceOSAdapter = {
  mode: "connected",
  async interpret(utterance) {
    const local = parseIntent(utterance);
    if (local.type === "emergency" || unavailable) return local;
    try {
      const res = await fetch("/api/intent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: utterance }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.status === 404 || res.status === 503) unavailable = true;
      if (!res.ok) return local;
      const { intent } = (await res.json()) as { intent: VoiceIntent };
      // The model can miss what the keyword rules catch; keep the more specific answer.
      return intent.type === "unknown" ? local : intent;
    } catch {
      return local;
    }
  },
};
