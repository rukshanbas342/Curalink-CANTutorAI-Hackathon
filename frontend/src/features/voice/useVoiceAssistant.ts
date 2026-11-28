// React hook that connects the conversation state machine to speech, slots and booking.
// Use it directly for a custom UI, or use <VoiceAssistant /> for the ready-made one.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  initialState,
  reduce,
  type ConversationContext,
  type ConversationEvent,
  type ConversationState,
  type Effect,
  type Utterance,
} from "./conversation.ts";
import { formatSlotTime } from "./format.ts";
import { createRepeatFilter } from "./intents.ts";
import { createCloudSpeechAdapter, type SpeechAdapter } from "./speech.ts";
import { STRINGS } from "./strings.ts";
import type {
  BookingRequest,
  BookingResult,
  DischargeDocument,
  Intent,
  Slot,
  VoiceLanguage,
  VoiceStatus,
} from "./types.ts";

export type VoiceAssistantOptions = {
  /** The discharge document open in the reader. */
  document: DischargeDocument;
  /** The section currently open in the reader, if any. */
  sectionId?: string;
  /** Language to listen and speak in. Changing it resets the conversation. */
  language: VoiceLanguage;
  /** Returns currently available slots for a clinician. Called each time times are offered. */
  getSlots: (clinicianId: string) => Promise<Slot[]>;
  /** Sends the booking request. Called only after the patient explicitly confirms. */
  onBook: (request: BookingRequest) => Promise<BookingResult>;
  /** Called when the assistant reads a section, so the reader can scroll to or highlight it. */
  onSectionFocus?: (sectionId: string) => void;
  /**
   * Override speech input and output. Default: ElevenLabs voice via /api/tts when deployed,
   * browser voice otherwise; browser speech recognition for listening.
   */
  speechAdapter?: SpeechAdapter;
};

export type VoiceConfirmation = {
  clinicianName: string;
  clinic: string;
  /** Full date, time and time zone in the patient's language. */
  when: string;
  timeZone: string;
  slot: Slot;
};

function normalizeResult(result: unknown): BookingResult {
  const r = result as BookingResult | undefined;
  if (r && r.ok === true) return r;
  if (r && r.ok === false && (r.reason === "unavailable" || r.reason === "error")) return r;
  return { ok: false, reason: "error" };
}

export function useVoiceAssistant(options: VoiceAssistantOptions) {
  const ctx: ConversationContext = {
    document: options.document,
    sectionId: options.sectionId,
    language: options.language,
  };
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const [adapter] = useState(() => options.speechAdapter ?? createCloudSpeechAdapter());
  const [state, setState] = useState<ConversationState>(() => initialState(ctx));
  const stateRef = useRef(state);
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [micDenied, setMicDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(0);

  const mounted = useRef(true);
  const speechToken = useRef(0);
  const stopRecognition = useRef<(() => void) | null>(null);
  const bookingInFlight = useRef(false);
  const [acceptText] = useState(() => createRepeatFilter());
  const runEffects = useRef<(effects: Effect[]) => void>(() => {});

  const dispatch = useCallback((event: ConversationEvent) => {
    const { state: next, effects } = reduce(stateRef.current, event, ctxRef.current);
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
    runEffects.current(effects);
  }, []);

  const stopSpeech = useCallback(() => {
    speechToken.current++;
    adapter.cancelSpeech();
    setSpeaking(false);
  }, [adapter]);

  const speak = useCallback(
    async (utterances: Utterance[], rate: number) => {
      const token = ++speechToken.current;
      adapter.cancelSpeech();
      if (!adapter.canSpeak) return;
      setSpeaking(true);
      for (const u of utterances) {
        if (token !== speechToken.current) return;
        await adapter.speak(u.text, { lang: STRINGS[u.lang].locale, rate });
      }
      if (token === speechToken.current && mounted.current) setSpeaking(false);
    },
    [adapter],
  );

  const track = (promise: Promise<unknown>) => {
    setPending((n) => n + 1);
    promise.finally(() => mounted.current && setPending((n) => n - 1));
  };

  runEffects.current = (effects) => {
    for (const effect of effects) {
      switch (effect.type) {
        case "speak":
          void speak(effect.utterances, effect.rate);
          break;
        case "stopSpeech":
          stopSpeech();
          break;
        case "focusSection":
          optionsRef.current.onSectionFocus?.(effect.sectionId);
          break;
        case "loadSlots": {
          const { clinicianId } = effect;
          track(
            Promise.resolve()
              .then(() => optionsRef.current.getSlots(clinicianId))
              .then(
                (slots) => mounted.current && dispatch({ type: "slotsLoaded", clinicianId, slots }),
                () => mounted.current && dispatch({ type: "slotsFailed", clinicianId }),
              ),
          );
          break;
        }
        case "book": {
          if (bookingInFlight.current) break; // never send twice
          bookingInFlight.current = true;
          const { request } = effect;
          track(
            Promise.resolve()
              .then(() => optionsRef.current.onBook(request))
              .then(normalizeResult, (): BookingResult => ({ ok: false, reason: "error" }))
              .then((result) => {
                bookingInFlight.current = false;
                if (mounted.current) dispatch({ type: "bookResult", result });
              }),
          );
          break;
        }
      }
    }
  };

  const sendText = useCallback(
    (text: string) => {
      if (!text.trim() || !acceptText(text)) return;
      setTranscript(text.trim());
      dispatch({ type: "utterance", text });
    },
    [acceptText, dispatch],
  );

  const stopListening = useCallback(() => {
    stopRecognition.current?.();
    stopRecognition.current = null;
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    const S = STRINGS[ctxRef.current.language].ui;
    if (!adapter.canListen) {
      setError(S.noMic);
      return;
    }
    stopListening();
    stopSpeech(); // let the patient interrupt playback
    setError(null);
    setMicDenied(false);
    setTranscript("");
    setListening(true);
    stopRecognition.current = adapter.listen({
      lang: STRINGS[ctxRef.current.language].locale,
      onResult: (text, isFinal) => {
        setTranscript(text);
        if (isFinal) sendText(text);
      },
      onError: (kind) => {
        if (kind === "denied") setMicDenied(true);
        else if (kind === "no-speech") setError(S.noSpeech);
        else if (kind !== "aborted") setError(S.micError);
      },
      onEnd: () => {
        stopRecognition.current = null;
        if (mounted.current) setListening(false);
      },
    });
  }, [adapter, sendText, stopListening, stopSpeech]);

  /** Stops the microphone and any playback. Does not cancel the conversation. */
  const stop = useCallback(() => {
    stopListening();
    stopSpeech();
  }, [stopListening, stopSpeech]);

  const act = useCallback((intent: Intent) => dispatch({ type: "intent", intent }), [dispatch]);

  // Release the microphone and audio when the component leaves the page.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopRecognition.current?.();
      stopRecognition.current = null;
      speechToken.current++;
      adapter.cancelSpeech();
    };
  }, [adapter]);

  // A different document or language starts a fresh conversation.
  const contextKey = `${options.document.id}|${options.language}`;
  const lastKey = useRef(contextKey);
  useEffect(() => {
    if (lastKey.current === contextKey) return;
    lastKey.current = contextKey;
    stopListening();
    dispatch({ type: "reset" });
  }, [contextKey, dispatch, stopListening]);

  const clinician = options.document.clinicians.find((c) => c.id === state.clinicianId);
  const slot = state.slots.find((s) => s.id === state.selectedSlotId);
  const confirmation: VoiceConfirmation | null =
    (state.phase === "confirming" || state.phase === "submitting") && clinician && slot
      ? {
          clinicianName: clinician.name,
          clinic: clinician.clinic,
          when: formatSlotTime(slot.start, clinician.timeZone, STRINGS[options.language].locale),
          timeZone: clinician.timeZone,
          slot,
        }
      : null;

  const status: VoiceStatus = micDenied
    ? "mic-denied"
    : listening
      ? "listening"
      : pending > 0 || state.phase === "submitting" || state.phase === "loading-slots"
        ? "processing"
        : speaking
          ? "speaking"
          : error
            ? "error"
            : "idle";

  return {
    status,
    phase: state.phase,
    /** What the assistant last said, in order (may mix languages when a section falls back to English). */
    messages: state.messages,
    /** Labels for numbered choices; pass the 1-based index to choose(). */
    options: state.options,
    /** Latest recognized or typed text. */
    transcript,
    error,
    confirmation,
    canListen: adapter.canListen,
    canSpeak: adapter.canSpeak,
    startListening,
    stopListening,
    stop,
    sendText,
    readFollowUp: () => act({ type: "read" }),
    repeatSlowly: () => act({ type: "repeat" }),
    book: () => act({ type: "book" }),
    choose: (index: number) => act({ type: "choose", index }),
    confirm: () => act({ type: "confirm" }),
    change: () => act({ type: "change" }),
    cancel: () => act({ type: "cancel" }),
  };
}

export type VoiceAssistantController = ReturnType<typeof useVoiceAssistant>;
