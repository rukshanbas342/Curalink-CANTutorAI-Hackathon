// "Ask CuraLink" adapter.
// 1. If the CuraLink VoiceOS app is running on this Mac, the request goes through it (same path as
//    speaking to VoiceOS): it reads the answer aloud and moves this page itself.
// 2. Otherwise /api/intent (OpenAI, server side) understands free phrasing in any language.
// 3. Otherwise the on-device keyword matcher. Emergencies are always checked on the device first.
import { askVoiceOS, voiceOSConnected } from "./bridge";
import { parseIntent } from "./intents";
import type { VoiceIntent, VoiceOSAdapter } from "./types";

let unavailable = false;
const viaVoiceOS = new WeakSet<VoiceIntent>();

/** True when the VoiceOS app already carried this request out (spoke it and moved the page). */
export const handledByVoiceOS = (intent: VoiceIntent) => viaVoiceOS.has(intent);

export const connectedVoiceOS: VoiceOSAdapter = {
  mode: "connected",
  async interpret(utterance, context) {
    const local = parseIntent(utterance);
    if (local.type === "emergency") return local;
    if (await voiceOSConnected()) {
      const intent = await askVoiceOS(utterance, context.speaking ?? context.language);
      if (intent) {
        viaVoiceOS.add(intent);
        return intent;
      }
    }
    if (unavailable) return local;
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
      return intent.type === "unknown" ? local : intent;
    } catch {
      return local;
    }
  },
};
