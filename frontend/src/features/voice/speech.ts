// Speech adapter: the only file that touches microphone and audio APIs.
//
// VoiceOS has no browser SDK or web API (checked against docs.voiceos.com, Nov 2026), so in-page
// listening and playback use the browser's Web Speech API. VoiceOS reaches this module through
// Dictation Mode, which types into the text box. Swap this adapter if a provider API appears.
//
// Note: Chrome's speech recognition sends audio to Google's servers. Use fictional data only.

export type ListenError = "denied" | "no-speech" | "aborted" | "other";

export type SpeechAdapter = {
  canListen: boolean;
  canSpeak: boolean;
  /** Starts one listening session. Returns a function that stops it and releases the microphone. */
  listen(options: {
    lang: string;
    onResult: (text: string, isFinal: boolean) => void;
    onError: (error: ListenError) => void;
    onEnd: () => void;
  }): () => void;
  /** Resolves when playback ends, fails or is cancelled. */
  speak(text: string, options: { lang: string; rate: number }): Promise<void>;
  cancelSpeech(): void;
};

type RecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};

/**
 * Splits long text into chunks of whole sentences (about 200 characters max),
 * because some browsers cut off long utterances. Short text stays in one piece.
 */
export function splitSentences(text: string, max = 200): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const sentence of text.trim().split(/(?<=[.!?])\s+/)) {
    if (current && current.length + sentence.length + 1 > max) {
      chunks.push(current);
      current = sentence;
    } else current = current ? `${current} ${sentence}` : sentence;
  }
  if (current) chunks.push(current);
  return chunks;
}

export function createBrowserSpeechAdapter(): SpeechAdapter {
  const w = typeof window === "undefined" ? undefined : (window as any);
  const Recognition: (new () => RecognitionLike) | undefined =
    w?.SpeechRecognition ?? w?.webkitSpeechRecognition;
  const synth: SpeechSynthesis | undefined = w?.speechSynthesis;

  const speakOne = (text: string, lang: string, rate: number) =>
    new Promise<void>((resolve) => {
      if (!synth) return resolve();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = rate;
      const prefix = lang.slice(0, 2).toLowerCase();
      const voice =
        synth.getVoices().find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ??
        synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (voice) utterance.voice = voice;
      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();
      synth.speak(utterance);
    });

  let cancelled = 0;

  return {
    canListen: Boolean(Recognition),
    canSpeak: Boolean(synth),
    listen({ lang, onResult, onError, onEnd }) {
      if (!Recognition) {
        onError("other");
        onEnd();
        return () => {};
      }
      const rec = new Recognition();
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        let text = "";
        let isFinal = false;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          text += event.results[i][0].transcript;
          if (event.results[i].isFinal) isFinal = true;
        }
        onResult(text.trim(), isFinal);
      };
      rec.onerror = (event) => {
        const code = event?.error;
        onError(
          code === "not-allowed" || code === "service-not-allowed"
            ? "denied"
            : code === "no-speech"
              ? "no-speech"
              : code === "aborted"
                ? "aborted"
                : "other",
        );
      };
      rec.onend = onEnd;
      try {
        rec.start();
      } catch {
        onError("other");
        onEnd();
      }
      return () => {
        rec.onresult = rec.onerror = rec.onend = null;
        try {
          rec.abort();
        } catch {
          // Already stopped.
        }
      };
    },
    async speak(text, { lang, rate }) {
      const token = cancelled;
      for (const sentence of splitSentences(text)) {
        if (token !== cancelled) return;
        await speakOne(sentence, lang, rate);
      }
    },
    cancelSpeech() {
      cancelled++;
      synth?.cancel();
    },
  };
}
