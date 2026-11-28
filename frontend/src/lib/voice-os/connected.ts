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
const spokenIn = new WeakMap<VoiceIntent, string>();

/** Language the request was spoken in, when it could be told. */
export const spokenLanguageOf = (intent: VoiceIntent) => spokenIn.get(intent);

/** Rough guess from the writing system, for when OpenAI isn't available. */
export function guessLanguage(text: string): string | undefined {
  if (/\p{Script=Tamil}/u.test(text)) return "ta";
  if (/\p{Script=Gurmukhi}/u.test(text)) return "pa";
  if (/\p{Script=Devanagari}/u.test(text)) return "hi";
  if (/\p{Script=Han}/u.test(text)) return /[嘅咗喺哋唔冇]/.test(text) ? "yue" : "zh";
  if (/\p{Script=Arabic}/u.test(text)) return "ar";
  return undefined;
}
const remember = (intent: VoiceIntent, spoken?: string) => {
  if (spoken) spokenIn.set(intent, spoken);
  return intent;
};

/** True when the VoiceOS app already carried this request out (spoke it and moved the page). */
export const handledByVoiceOS = (intent: VoiceIntent) => viaVoiceOS.has(intent);

export const connectedVoiceOS: VoiceOSAdapter = {
  mode: "connected",
  async interpret(utterance, context) {
    const local = remember(parseIntent(utterance), guessLanguage(utterance));
    if (local.type === "emergency") return local;
    if (await voiceOSConnected()) {
      const answer = await askVoiceOS(utterance, context.speakingChosen);
      if (answer) {
        viaVoiceOS.add(answer.intent);
        return remember(answer.intent, answer.spoken ?? guessLanguage(utterance));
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
      const { intent, spoken } = (await res.json()) as { intent: VoiceIntent; spoken?: string };
      return intent.type === "unknown"
        ? local
        : remember(intent, spoken ?? guessLanguage(utterance));
    } catch {
      return local;
    }
  },
};
