// Public types for the voice assistant. Align these with docs/backend-contract.md once it exists.

export type VoiceLanguage = "en" | "fr" | "ta";

/** Clinician-reviewed text per language. Leave a language out until its translation is reviewed. */
export type LocalizedText = Partial<Record<VoiceLanguage, string>>;

export type Clinician = {
  id: string;
  name: string;
  clinic: string;
  /** IANA time zone used to read appointment times, e.g. "America/Toronto". */
  timeZone: string;
};

export type DocumentSection = {
  id: string;
  kind: "follow-up" | "medication" | "warning-signs" | "other";
  title: LocalizedText;
  /** Read aloud verbatim. */
  body: LocalizedText;
  /** Clinician to book with for this follow-up, if any. */
  clinicianId?: string;
};

export type DischargeDocument = {
  id: string;
  patientName: string;
  sections: DocumentSection[];
  clinicians: Clinician[];
};

export type Slot = {
  id: string;
  clinicianId: string;
  /** ISO 8601 instant, e.g. "2026-12-02T15:30:00Z". */
  start: string;
  durationMinutes: number;
};

export type BookingRequest = {
  documentId: string;
  sectionId: string;
  clinicianId: string;
  slotId: string;
  slotStart: string;
  timeZone: string;
  language: VoiceLanguage;
};

export type BookingResult =
  | { ok: true; requestId?: string }
  | { ok: false; reason: "unavailable" | "error"; message?: string };

export type Intent =
  | { type: "read" }
  | { type: "repeat" }
  | { type: "book" }
  | { type: "choose"; index: number }
  | { type: "confirm" }
  | { type: "change" }
  | { type: "cancel" }
  | { type: "unknown"; text: string };

/** What the assistant is doing right now, for the UI. */
export type VoiceStatus = "idle" | "listening" | "processing" | "speaking" | "mic-denied" | "error";
