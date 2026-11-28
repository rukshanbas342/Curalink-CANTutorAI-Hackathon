// Voice OS state machine. Connects speech recognition → transcript review → adapter.interpret()
// → execute(intent) → reply (shown and optionally read aloud). No UI here.
//
//   ready ──start──▶ listening ──heard──▶ processing ──▶ response   (heard text is sent at once)
//     ▲                 │ error                         (edit)                     │
//     └──── retry ◀─── error / permission-denied / unsupported ◀────────────────────┘
//
// Typed requests skip the transcript step (the patient already wrote exactly what they meant).
import { useCallback, useRef, useState } from "react";
import { useSpeechPlayback } from "../speech/useSpeechPlayback";
import { useCloudRecognition } from "../speech/useCloudRecognition";
import type { RecognitionError } from "../speech/useSpeechRecognition";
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
  /** Show the assistant's earlier answers in another language. The patient's words stay as said. */
  retranslate: (language: string) => void;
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
  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  const translation = useRef(0);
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
  // Act on what was heard straight away; it appears in the conversation as "You: …", and the
  // patient can simply say it again if it was misheard.
  const submitRef = useRef<(text: string) => void>(() => {});
  const recognition = useCloudRecognition({
    onFinal: (heard) => submitRef.current(heard),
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
        if (speakReplies && !reply.silent) speak(reply);
      } catch {
        setState("error");
      }
    },
    [adapter, context, execute, playback, speak, speakReplies],
  );

  submitRef.current = (text) => void submit(text);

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

  const retranslate = useCallback(async (language: string) => {
    const mine = ++translation.current;
    const updated = new Map<number, VoiceReply>();
    for (const turn of turnsRef.current) {
      if (turn.role !== "assistant" || !turn.retranslate || turn.language === language) continue;
      try {
        updated.set(turn.id, await turn.retranslate(language));
      } catch {
        /* Keep the original wording. */
      }
    }
    if (mine !== translation.current || !updated.size) return;
    setTurns((all) =>
      all.map((turn) => {
        const next = updated.get(turn.id);
        return next && turn.role === "assistant"
          ? { ...next, retranslate: turn.retranslate, role: "assistant", id: turn.id }
          : turn;
      }),
    );
    setLastReply((last) => {
      const id = [...turnsRef.current].reverse().find((t) => t.role === "assistant")?.id;
      const next = id === undefined ? undefined : updated.get(id);
      return next ?? last;
    });
  }, []);

  return {
    state,
    retranslate: (language) => void retranslate(language),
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
