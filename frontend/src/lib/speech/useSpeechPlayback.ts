// Read-aloud engine (browser speech synthesis). No UI here: components receive the state
// and call the returned functions. A future cloud TTS can replace this hook as long as it
// returns the same shape (SpeechPlayback).
import { useCallback, useEffect, useRef, useState } from "react";

export type PlaybackState = "idle" | "playing" | "paused";

export type SpeechPlayback = {
  supported: boolean;
  state: PlaybackState;
  /** Index of the segment being read. */
  index: number;
  /** Character range of the word being read in the current segment, where the browser reports it. */
  word: { start: number; end: number } | null;
  rate: number;
  error: "failed" | null;
  /** Start reading segments[start]; with continuous, carry on through the following segments. */
  play: (
    segments: string[],
    options: { locale: string; start?: number; continuous?: boolean },
  ) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  /** Read the current segment again from the beginning. */
  repeat: () => void;
  setRate: (rate: number) => void;
  /** Whether the device reports a voice for this locale (true while voices are still loading). */
  hasVoice: (locale: string) => boolean;
};

const synth = () =>
  typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

function useVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => synth()?.getVoices() ?? []);
  useEffect(() => {
    const s = synth();
    if (!s) return;
    const update = () => setVoices(s.getVoices());
    s.addEventListener?.("voiceschanged", update);
    return () => s.removeEventListener?.("voiceschanged", update);
  }, []);
  return voices;
}

const matchesLocale = (voice: SpeechSynthesisVoice, locale: string) => {
  const v = voice.lang.replace("_", "-").toLowerCase();
  const l = locale.toLowerCase();
  return v === l || v.split("-")[0] === l.split("-")[0];
};

export function useSpeechPlayback({
  onFinished,
}: { onFinished?: () => void } = {}): SpeechPlayback {
  const supported = !!synth();
  const voices = useVoices();
  const [state, setState] = useState<PlaybackState>("idle");
  const [index, setIndex] = useState(0);
  const [word, setWord] = useState<{ start: number; end: number } | null>(null);
  const [rate, setRateState] = useState(1);
  const [error, setError] = useState<"failed" | null>(null);

  // Refs keep utterance callbacks pointing at current values.
  const job = useRef<{ segments: string[]; locale: string; continuous: boolean }>({
    segments: [],
    locale: "en-CA",
    continuous: false,
  });
  const token = useRef(0);
  const rateRef = useRef(1);
  const indexRef = useRef(0);
  const voicesRef = useRef(voices);
  voicesRef.current = voices;
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const speakAt = useCallback((i: number) => {
    const s = synth();
    const text = job.current.segments[i];
    if (!s || text === undefined) return;
    const mine = ++token.current;
    s.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = job.current.locale;
    const voice = voicesRef.current.find((v) => matchesLocale(v, job.current.locale));
    if (voice) utterance.voice = voice;
    utterance.rate = rateRef.current;
    utterance.onboundary = (e) => {
      if (mine !== token.current || e.name !== "word") return;
      const length = e.charLength || text.slice(e.charIndex).search(/\s|$/);
      setWord({ start: e.charIndex, end: e.charIndex + Math.max(length, 1) });
    };
    utterance.onend = () => {
      if (mine !== token.current) return;
      setWord(null);
      if (job.current.continuous && i + 1 < job.current.segments.length) {
        speakAt(i + 1);
      } else {
        setState("idle");
        finishedRef.current?.();
      }
    };
    utterance.onerror = (e) => {
      if (mine !== token.current || e.error === "interrupted" || e.error === "canceled") return;
      setError("failed");
      setState("idle");
      setWord(null);
    };
    indexRef.current = i;
    setIndex(i);
    setWord(null);
    setError(null);
    setState("playing");
    s.speak(utterance);
  }, []);

  const play: SpeechPlayback["play"] = useCallback(
    (segments, { locale, start = 0, continuous = false }) => {
      job.current = { segments, locale, continuous };
      speakAt(start);
    },
    [speakAt],
  );
  const stop = useCallback(() => {
    token.current++;
    synth()?.cancel();
    setState("idle");
    setWord(null);
  }, []);
  const pause = useCallback(() => {
    synth()?.pause();
    setState("paused");
  }, []);
  const resume = useCallback(() => {
    synth()?.resume();
    setState("playing");
  }, []);
  const repeat = useCallback(() => speakAt(indexRef.current), [speakAt]);
  const setRate = useCallback(
    (next: number) => {
      rateRef.current = next;
      setRateState(next);
      // Speech synthesis can't change speed mid-utterance: restart the current section.
      if (synth()?.speaking) speakAt(indexRef.current);
    },
    [speakAt],
  );
  const hasVoice = useCallback(
    (locale: string) => !voices.length || voices.some((v) => matchesLocale(v, locale)),
    [voices],
  );

  useEffect(
    () => () => {
      token.current++;
      synth()?.cancel();
    },
    [],
  );

  return {
    supported,
    state,
    index,
    word,
    rate,
    error,
    play,
    pause,
    resume,
    stop,
    repeat,
    setRate,
    hasVoice,
  };
}
