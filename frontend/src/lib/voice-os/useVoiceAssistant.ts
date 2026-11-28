// Voice OS state machine. Connects speech recognition → transcript review → adapter.interpret()
// → execute(intent) → reply (shown and optionally read aloud). No UI here.
//
//   ready ──start──▶ listening ──heard──▶ transcript ──continue──▶ processing ──▶ response
//     ▲                 │ error                         (edit)                     │
//     └──── retry ◀─── error / permission-denied / unsupported ◀────────────────────┘
//
// Typed requests skip the transcript step (the patient already wrote exactly what they meant).
import { useCallback, useRef, useState } from "react";
import { useSpeechPlayback } from "../speech/useSpeechPlayback";
import { useSpeechRecognition, type RecognitionError } from "../speech/useSpeechRecognition";
import type {
  VoiceContext,
  VoiceIntent,
  VoiceOSAdapter,
  VoiceReply,
  VoiceState,
  VoiceTurn,
} from "./types";

export type VoiceAssistantController = {
  state: VoiceState;
  /** Why listening failed, when state is "error". */
  error: RecognitionError | null;
  /** Live words while listening, or the editable transcript in the "transcript" state. */
  transcript: string;
  setTranscript: (text: string) => void;
  turns: VoiceTurn[];
  lastReply: VoiceReply | null;
  speaking: boolean;
  speakReplies: boolean;
  setSpeakReplies: (on: boolean) => void;
  mode: VoiceOSAdapter["mode"];
  startListening: () => void;
  stopListening: () => void;
  /** Send text (typed, or the reviewed transcript) to the assistant. */
  submit: (text: string) => void;
  retry: () => void;
  repeatReply: () => void;
  stopSpeaking: () => void;
  /** Stop everything (used when the assistant closes). */
  reset: () => void;
};

export function useVoiceAssistant({
  adapter,
  context,
  recognitionLocale,
  execute,
}: {
  adapter: VoiceOSAdapter;
  context: VoiceContext;
  recognitionLocale: string;
  /** Carry out the intent in the app and describe the result. Must not confirm sensitive actions. */
  execute: (intent: VoiceIntent, utterance: string) => Promise<VoiceReply> | VoiceReply;
}): VoiceAssistantController {
  const [state, setState] = useState<VoiceState>("ready");
  const [error, setError] = useState<RecognitionError | null>(null);
  const [transcript, setTranscript] = useState("");
  const [turns, setTurns] = useState<VoiceTurn[]>([]);
  const [lastReply, setLastReply] = useState<VoiceReply | null>(null);
  const [speakReplies, setSpeakReplies] = useState(true);
  const nextId = useRef(0);
  const playback = useSpeechPlayback();

  const onError = useCallback((error: RecognitionError) => {
    setError(error);
    setState(
      error === "permission-denied"
        ? "permission-denied"
        : error === "unsupported"
          ? "unsupported"
          : "error",
    );
  }, []);
  const recognition = useSpeechRecognition({
    onFinal: (heard) => {
      setTranscript(heard);
      setState("transcript");
    },
    onError,
  });

  const speak = useCallback(
    (reply: VoiceReply) => {
      if (playback.supported) playback.play([reply.text], { locale: reply.locale });
    },
    [playback],
  );

  const submit = useCallback(
    async (text: string) => {
      const utterance = text.trim();
      if (!utterance) return;
      playback.stop();
      setTurns((t) => [...t, { role: "patient", text: utterance, id: nextId.current++ }]);
      setTranscript("");
      setState("processing");
      try {
        const intent = await adapter.interpret(utterance, context);
        const reply = await execute(intent, utterance);
        setLastReply(reply);
        setTurns((t) => [...t, { role: "assistant", id: nextId.current++, ...reply }]);
        setState("response");
        if (speakReplies) speak(reply);
      } catch {
        setState("error");
      }
    },
    [adapter, context, execute, playback, speak, speakReplies],
  );

  const startListening = useCallback(() => {
    playback.stop();
    setTranscript("");
    if (!recognition.supported) {
      setState("unsupported");
      return;
    }
    setState("listening");
    recognition.start(recognitionLocale);
  }, [playback, recognition, recognitionLocale]);

  const stopListening = useCallback(() => recognition.stop(), [recognition]);
  const retry = useCallback(() => startListening(), [startListening]);
  const repeatReply = useCallback(() => lastReply && speak(lastReply), [lastReply, speak]);
  const reset = useCallback(() => {
    recognition.abort();
    playback.stop();
    setState((s) => (s === "listening" || s === "processing" ? "ready" : s));
  }, [playback, recognition]);

  return {
    state,
    error,
    transcript: state === "listening" ? recognition.interim : transcript,
    setTranscript,
    turns,
    lastReply,
    speaking: playback.state === "playing",
    speakReplies,
    setSpeakReplies: (on) => {
      setSpeakReplies(on);
      if (!on) playback.stop();
    },
    mode: adapter.mode,
    startListening,
    stopListening,
    submit: (text) => void submit(text),
    retry,
    repeatReply,
    stopSpeaking: playback.stop,
    reset,
  };
}
