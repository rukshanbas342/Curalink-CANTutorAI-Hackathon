// Shared Voice OS types. Presentation components depend only on these, never on the
// recognition engine, intent parser or app actions.
import type { InterfaceLanguage } from "../../i18n/languages";

/** The seven visible assistant states, plus "unsupported" for browsers without speech input. */
export type VoiceState =
  | "ready" // Waiting for the patient
  | "listening" // Microphone active
  | "processing" // Interpreting / acting on the request
  | "response" // Assistant answer shown
  | "transcript" // Patient reviews and can correct what was heard
  | "permission-denied" // Microphone blocked: explain and offer typing
  | "unsupported" // No speech recognition in this browser: offer typing
  | "error"; // Didn't catch it: offer retry

/** "current" = the document the patient has open (falls back to the latest discharge summary). */
export type DocumentRef = "discharge" | "medication" | "current";

/** What the patient asked for, independent of how the app carries it out. */
export type VoiceIntent =
  | { type: "emergency" }
  | { type: "switch_language"; language: InterfaceLanguage }
  /** Listen and reply in another language; the menus stay as they are. */
  | { type: "set_speaking_language"; language: string }
  | { type: "open_documents" }
  | {
      type: "read_document";
      document: DocumentRef;
      /** Language code requested for the document, if the patient named one. */
      language?: string;
      section?: string;
    }
  | { type: "next_appointment" }
  | { type: "book_follow_up"; /** Doctor the patient named, if any. */ doctor?: string }
  | { type: "find_doctor"; languages: string[] }
  /** A health question the patient's documents don't answer: never guessed. */
  | { type: "not_covered" }
  /** Start the daily recovery check-in as a conversation. */
  | { type: "start_checkin" }
  /** An answer to the current check-in question (undefined = not understood). */
  | { type: "checkin_answer"; answer?: "yes" | "no" | "same" | "worse" | "unsure" | "cancel" }
  | { type: "unknown" };

/** A button the assistant offers with its answer. Selecting it is the patient's explicit choice. */
export type VoiceAction = { id: string; label: string; onSelect: () => void };

export type VoiceReply = {
  text: string;
  /** Locale to read the reply aloud in (it may differ from the old UI language after a switch). */
  locale: string;
  /** Language code of the reply text, for the lang attribute. */
  language: string;
  actions?: VoiceAction[];
  /** Don't read this reply aloud: something else (the document reader) is speaking. */
  silent?: boolean;
  /** The same answer in another language, without repeating any navigation. */
  retranslate?: (language: string) => Promise<VoiceReply>;
  /** Mark replies that must be visually emphasised, e.g. emergencies. */
  tone?: "default" | "urgent";
};

export type VoiceTurn =
  | { role: "patient"; text: string; id: number }
  | ({ role: "assistant"; id: number } & VoiceReply);

export type VoiceContext = {
  language: InterfaceLanguage;
  /** Language the patient is speaking with the assistant, if different. */
  speaking?: string;
  /** Set only when the patient explicitly chose a language to be answered in. */
  speakingChosen?: string;
};

/**
 * Integration point for the real CuraLink Voice OS (or any NLU/LLM service).
 * Implement interpret() and pass the adapter to the assistant. The UI doesn't change.
 */
export interface VoiceOSAdapter {
  /** Human-readable mode shown in the assistant header, e.g. "On-device demo mode". */
  readonly mode: "on-device" | "connected";
  interpret(utterance: string, context: VoiceContext): Promise<VoiceIntent>;
}
