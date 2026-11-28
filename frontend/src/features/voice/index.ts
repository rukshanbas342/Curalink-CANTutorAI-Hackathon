// Public entry point for the voice feature. Import from "features/voice", not from inner files.
export { VoiceAssistant, type VoiceAssistantProps } from "./VoiceAssistant.tsx";
export {
  useVoiceAssistant,
  type VoiceAssistantController,
  type VoiceAssistantOptions,
  type VoiceConfirmation,
} from "./useVoiceAssistant.ts";
export {
  createBrowserSpeechAdapter,
  createCloudSpeechAdapter,
  type SpeechAdapter,
} from "./speech.ts";
export { createFixtureBooking, sampleDocument, sampleSlots } from "./fixtures.ts";
export type {
  BookingRequest,
  BookingResult,
  Clinician,
  DischargeDocument,
  DocumentSection,
  LocalizedText,
  Slot,
  VoiceLanguage,
  VoiceStatus,
} from "./types.ts";
