// Builds the translated `labels` objects the shared components expect, from the i18n t() function.
// Engineers integrating these components elsewhere can reuse these builders.
import type { AppointmentConfirmationLabels } from "../../components/appointments/AppointmentConfirmation";
import type { DocumentReaderLabels } from "../../components/accessibility/DocumentReader";
import type { PlaybackControlLabels } from "../../components/accessibility/PlaybackControls";
import type { DoctorFilterLabels } from "../../components/doctors/DoctorFilters";
import type { DoctorCardLabels } from "../../components/doctors/DoctorCard";
import type { VoiceAssistantLabels } from "../../components/voice-os/VoiceAssistant";
import type { TranslateFn } from "../../i18n/I18nProvider";
import type { AppointmentStatus } from "../../lib/appointmentService";

export const playbackLabels = (t: TranslateFn): PlaybackControlLabels => ({
  group: t("reader.controls"),
  play: t("reader.play"),
  pause: t("reader.pause"),
  resume: t("reader.resume"),
  repeat: t("reader.repeat"),
  slow: t("reader.slow"),
  normal: t("reader.normal"),
  stop: t("reader.stop"),
  previous: t("reader.previous"),
  next: t("reader.next"),
});

export const readerLabels = (t: TranslateFn, currentHeading: string): DocumentReaderLabels => ({
  sections: t("reader.sections"),
  sectionOf: (n, total) => t("reader.sectionOf", { n, total }),
  nowReading: t("reader.nowReading", { section: currentHeading }),
  playback: playbackLabels(t),
});

export const voiceAssistantLabels = (t: TranslateFn): VoiceAssistantLabels => ({
  title: t("voice.title"),
  speakIn: t("voice.speakIn"),
  subtitle: t("voice.subtitle"),
  close: t("voice.close"),
  mode: t("voice.mode"),
  you: t("voice.you"),
  tryOne: t("voice.tryOne"),
  typeLabel: t("voice.typeLabel"),
  typePlaceholder: t("voice.typePlaceholder"),
  send: t("voice.send"),
  readAnswers: t("voice.readAnswers"),
  interaction: {
    ready: t("voice.stateReady"),
    listening: t("voice.stateListening"),
    processing: t("voice.stateProcessing"),
    transcript: t("voice.stateTranscript"),
    permission: t("voice.statePermission"),
    permissionHelp: t("voice.statePermissionHelp"),
    unsupported: t("voice.stateUnsupported"),
    error: t("voice.stateError"),
    errorHelp: t("voice.stateErrorHelp"),
    start: t("voice.start"),
    stop: t("voice.stop"),
    retry: t("voice.retry"),
  },
  transcript: {
    heading: t("voice.stateTranscript"),
    help: t("voice.stateTranscriptHelp"),
    field: t("voice.heardLabel"),
    continue: t("voice.continue"),
    retry: t("voice.retry"),
  },
  response: {
    assistant: t("voice.assistant"),
    repeat: t("voice.repeat"),
    stopSpeaking: t("voice.stopSpeaking"),
  },
});

export const doctorFilterLabels = (t: TranslateFn, activeCount: number): DoctorFilterLabels => ({
  filters: t("doctors.filters"),
  filtersWithCount: t("doctors.filtersCount", { count: activeCount }),
  specialty: t("doctors.specialty"),
  languages: t("doctors.languages"),
  languagesHelp: t("doctors.languagesHelp"),
  clearAll: t("doctors.clearAll"),
  activeFilters: t("doctors.activeFilters"),
  removeFilter: (label) => t("doctors.removeFilter", { label }),
});

export const doctorCardLabels = (t: TranslateFn, name: string): DoctorCardLabels => ({
  save: t("doctors.save", { name }),
  unsave: t("doctors.unsave", { name }),
  availability: t("doctors.availability"),
  portrait: t("doctors.portrait", { name }),
  speaksYours: t("doctors.speaksYours"),
});

export const confirmationLabels = (t: TranslateFn): AppointmentConfirmationLabels => ({
  title: t("confirm.title"),
  prompt: t("confirm.prompt"),
  clinician: t("confirm.clinician"),
  clinic: t("confirm.clinic"),
  location: t("confirm.location"),
  locationPending: t("confirm.locationPending"),
  date: t("confirm.date"),
  time: t("confirm.time"),
  timeZone: t("confirm.timezone"),
  status: t("confirm.status"),
  confirm: t("confirm.confirm"),
  change: t("confirm.change"),
  cancel: t("confirm.cancel"),
  cancelQuestion: t("confirm.cancelQuestion"),
  cancelYes: t("confirm.cancelYes"),
  cancelNo: t("confirm.cancelNo"),
  sending: t("confirm.sending"),
});

export const statusLabel = (t: TranslateFn, status: AppointmentStatus) => t(`status.${status}`);
export const statusMessage = (t: TranslateFn, status: AppointmentStatus) =>
  t(`status.${status}Message`);
