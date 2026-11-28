// Read-aloud engine. No UI here: components receive the state and call the returned functions.
// Uses the ElevenLabs voice when it is available (see cloudVoice.ts) and the browser's speech
// synthesis otherwise. Word highlighting only happens with the browser voice.
import { useCallback, useEffect, useRef, useState } from "react";
import { cloudSpeechUrl, cloudSupports, cloudVoiceAvailable } from "./cloudVoice";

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
  const supported = !!synth() || cloudVoiceAvailable();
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
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const pausedRef = useRef(false);

  /** Silences whichever voice is currently speaking. */
  const silence = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    synth()?.cancel();
  }, []);

  /** After a segment: carry on to the next one, or report that reading has finished. */
  const advance = useRef<(i: number) => void>(() => {});

  const speakWithBrowser = useCallback((i: number, mine: number) => {
    const s = synth();
    const text = job.current.segments[i];
    if (!s) {
      setError("failed");
      setState("idle");
      return;
    }
    const voice = voicesRef.current.find((v) => matchesLocale(v, job.current.locale));
    // No voice for this language (e.g. Tamil on most computers): an English voice would only
    // read the numbers and punctuation, so stop and report it instead.
    if (!voice && voicesRef.current.length) {
      setError("failed");
      setState("idle");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = job.current.locale;
    if (voice) utterance.voice = voice;
    utterance.rate = rateRef.current;
    utterance.onboundary = (e) => {
      if (mine !== token.current || e.name !== "word") return;
      const length = e.charLength || text.slice(e.charIndex).search(/\s|$/);
      setWord({ start: e.charIndex, end: e.charIndex + Math.max(length, 1) });
    };
    utterance.onend = () => {
      if (mine !== token.current) return;
      advance.current(i);
    };
    utterance.onerror = (e) => {
      if (mine !== token.current || e.error === "interrupted" || e.error === "canceled") return;
      setError("failed");
      setState("idle");
      setWord(null);
    };
    s.speak(utterance);
    if (pausedRef.current) s.pause();
  }, []);

  const speakAt = useCallback(
    (i: number) => {
      const text = job.current.segments[i];
      if (text === undefined) return;
      const mine = ++token.current;
      silence();
      pausedRef.current = false;
      indexRef.current = i;
      setIndex(i);
      setWord(null);
      setError(null);
      setState("playing");
      if (!cloudVoiceAvailable() || !cloudSupports(job.current.locale))
        return speakWithBrowser(i, mine);
      void cloudSpeechUrl(text).then((url) => {
        if (mine !== token.current) return;
        if (!url) return speakWithBrowser(i, mine);
        const audio = new Audio(url);
        audio.playbackRate = rateRef.current;
        audio.onended = () => {
          if (mine === token.current) advance.current(i);
        };
        audioRef.current = audio;
        // Autoplay can be refused by the browser: use its own voice instead.
        if (!pausedRef.current)
          audio.play().catch(() => {
            if (mine !== token.current || pausedRef.current) return;
            audioRef.current = null;
            speakWithBrowser(i, mine);
          });
      });
    },
    [silence, speakWithBrowser],
  );

  advance.current = (i) => {
    setWord(null);
    if (job.current.continuous && i + 1 < job.current.segments.length) {
      speakAt(i + 1);
    } else {
      setState("idle");
      finishedRef.current?.();
    }
  };

  const play: SpeechPlayback["play"] = useCallback(
    (segments, { locale, start = 0, continuous = false }) => {
      job.current = { segments, locale, continuous };
      speakAt(start);
    },
    [speakAt],
  );
  const stop = useCallback(() => {
    token.current++;
    silence();
    setState("idle");
    setWord(null);
  }, [silence]);
  const pause = useCallback(() => {
    pausedRef.current = true;
    audioRef.current?.pause();
    synth()?.pause();
    setState("paused");
  }, []);
  const resume = useCallback(() => {
    pausedRef.current = false;
    if (audioRef.current) void audioRef.current.play().catch(() => setState("idle"));
    else synth()?.resume();
    setState("playing");
  }, []);
  const repeat = useCallback(() => speakAt(indexRef.current), [speakAt]);
  const setRate = useCallback(
    (next: number) => {
      rateRef.current = next;
      setRateState(next);
      if (audioRef.current) audioRef.current.playbackRate = next;
      // Speech synthesis can't change speed mid-utterance: restart the current section.
      else if (synth()?.speaking) speakAt(indexRef.current);
    },
    [speakAt],
  );
  const hasVoice = useCallback(
    (locale: string) =>
      (cloudVoiceAvailable() && cloudSupports(locale)) ||
      !voices.length ||
      voices.some((v) => matchesLocale(v, locale)),
    [voices],
  );

  useEffect(
    () => () => {
      token.current++;
      silence();
    },
    [silence],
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
