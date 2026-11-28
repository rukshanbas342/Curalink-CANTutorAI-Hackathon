// Speech-to-text engine (browser Web Speech API). Owns microphone access and permission errors
// so presentation components never touch them. A Voice OS / cloud ASR implementation can
// replace this hook if it returns the same SpeechRecognitionController shape.
import { useCallback, useEffect, useRef, useState } from "react";

export type RecognitionError =
  | "permission-denied"
  | "unsupported"
  | "no-speech"
  | "network"
  | "microphone" // no microphone, or macOS / Windows blocks the browser from using it
  | "language" // the browser can't recognise this language
  | "failed";

export type SpeechRecognitionController = {
  supported: boolean;
  listening: boolean;
  /** Live, not-yet-final transcript while the patient is speaking. */
  interim: string;
  start: (locale: string) => void;
  /** Stop and keep what was heard so far. */
  stop: () => void;
  /** Stop and discard. */
  abort: () => void;
};

// Minimal typing: the Web Speech recognition API isn't in TypeScript's DOM library.
type RecognitionResultList = ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
type RecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { resultIndex: number; results: RecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type RecognitionConstructor = new () => RecognitionInstance;

const getConstructor = (): RecognitionConstructor | undefined => {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export function useSpeechRecognition({
  onFinal,
  onError,
}: {
  onFinal: (transcript: string) => void;
  onError: (error: RecognitionError) => void;
}): SpeechRecognitionController {
  const Ctor = getConstructor();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const recognition = useRef<RecognitionInstance | null>(null);
  const callbacks = useRef({ onFinal, onError });
  callbacks.current = { onFinal, onError };

  const start = useCallback(
    (locale: string) => {
      if (!Ctor) {
        callbacks.current.onError("unsupported");
        return;
      }
      recognition.current?.abort();
      const r = new Ctor();
      r.lang = locale;
      r.interimResults = true;
      r.continuous = false;
      r.maxAlternatives = 1;
      let finalText = "";
      let latest = "";
      let failed = false;
      let aborted = false;
      r.onresult = (e) => {
        let pending = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const result = e.results[i];
          if (result.isFinal) finalText += result[0].transcript;
          else pending += result[0].transcript;
        }
        latest = (finalText + pending).trim();
        setInterim(latest);
      };
      r.onerror = (e) => {
        console.warn("Speech recognition error:", e.error, "language:", locale);
        if (e.error === "aborted") {
          aborted = true;
          return;
        }
        failed = true;
        callbacks.current.onError(
          e.error === "not-allowed" || e.error === "service-not-allowed"
            ? "permission-denied"
            : e.error === "no-speech"
              ? "no-speech"
              : e.error === "network"
                ? "network"
                : e.error === "audio-capture"
                  ? "microphone"
                  : e.error === "language-not-supported"
                    ? "language"
                    : "failed",
        );
      };
      r.onend = () => {
        setListening(false);
        if (recognition.current === r) recognition.current = null;
        if (failed || aborted) return;
        const heard = finalText.trim() || latest;
        if (heard) callbacks.current.onFinal(heard);
        else callbacks.current.onError("no-speech");
      };
      recognition.current = r;
      setInterim("");
      setListening(true);
      try {
        r.start(); // The browser asks for microphone permission here.
      } catch {
        setListening(false);
        callbacks.current.onError("failed");
      }
    },
    [Ctor],
  );

  const stop = useCallback(() => recognition.current?.stop(), []);
  const abort = useCallback(() => {
    recognition.current?.abort();
    setListening(false);
  }, []);

  useEffect(() => () => recognition.current?.abort(), []);

  return { supported: !!Ctor, listening, interim, start, stop, abort };
}
