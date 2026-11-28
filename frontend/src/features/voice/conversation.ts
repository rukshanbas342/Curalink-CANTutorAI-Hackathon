// Conversation logic as a pure state machine: (state, event, context) -> new state + effects.
// No browser APIs here, so every rule can be tested without a microphone.
//
// Safety rules enforced here:
// - Sections are read verbatim, and only text that exists for that language (reviewed) is used.
// - A booking is sent only from the "confirming" phase after an explicit confirm.
// - While a request is being sent, every other input is ignored (no double booking).
// - "Your request was sent" is said only after the booking callback reports success.
import { formatSlotTime } from "./format.ts";
import { parseIntent } from "./intents.ts";
import { STRINGS } from "./strings.ts";
import type {
  BookingRequest,
  BookingResult,
  Clinician,
  DischargeDocument,
  DocumentSection,
  Intent,
  Slot,
  VoiceLanguage,
} from "./types.ts";

export type Phase =
  | "idle"
  | "choosing-section"
  | "choosing-clinician"
  | "loading-slots"
  | "choosing-slot"
  | "confirming"
  | "submitting";

export type Utterance = { text: string; lang: VoiceLanguage };

export type ConversationState = {
  phase: Phase;
  /** What the assistant last said, in order. Shown on screen and replayed by "repeat". */
  messages: Utterance[];
  /** Labels for the numbered choices in the current phase. */
  options: string[];
  /** The follow-up section the patient last heard or is booking for. */
  sectionId?: string;
  clinicianId?: string;
  slots: Slot[];
  selectedSlotId?: string;
  /** What to do after the patient picks a follow-up section. */
  pending?: "read" | "book";
};

export type ConversationContext = {
  document: DischargeDocument;
  /** Section currently open in the reader, if any. */
  sectionId?: string;
  language: VoiceLanguage;
};

export type ConversationEvent =
  | { type: "utterance"; text: string }
  | { type: "intent"; intent: Intent }
  | { type: "slotsLoaded"; clinicianId: string; slots: Slot[] }
  | { type: "slotsFailed"; clinicianId: string }
  | { type: "bookResult"; result: BookingResult }
  | { type: "reset" };

export type Effect =
  | { type: "speak"; utterances: Utterance[]; rate: number }
  | { type: "stopSpeech" }
  | { type: "focusSection"; sectionId: string }
  | { type: "loadSlots"; clinicianId: string }
  | { type: "book"; request: BookingRequest };

export type Transition = { state: ConversationState; effects: Effect[] };

export const NORMAL_RATE = 1;
export const SLOW_RATE = 0.75;

export function initialState(ctx: ConversationContext): ConversationState {
  return {
    phase: "idle",
    messages: [{ text: STRINGS[ctx.language].prompts.welcome, lang: ctx.language }],
    options: [],
    slots: [],
  };
}

const followUps = (doc: DischargeDocument) => doc.sections.filter((s) => s.kind === "follow-up");
const titleOf = (s: DocumentSection, lang: VoiceLanguage) => s.title[lang] ?? s.title.en ?? s.id;
const clinicianOf = (ctx: ConversationContext, id?: string) =>
  ctx.document.clinicians.find((c) => c.id === id);

function say(
  state: ConversationState,
  ctx: ConversationContext,
  text: string,
  patch: Partial<ConversationState> = {},
): Transition {
  const messages = [{ text, lang: ctx.language }];
  return {
    state: { ...state, ...patch, messages },
    effects: [{ type: "speak", utterances: messages, rate: NORMAL_RATE }],
  };
}

const IDLE: Partial<ConversationState> = {
  phase: "idle",
  options: [],
  pending: undefined,
  slots: [],
  selectedSlotId: undefined,
};

/** Picks a follow-up section, preferring the given ids in order. */
function resolveFollowUp(
  ctx: ConversationContext,
  preferred: (string | undefined)[],
): DocumentSection | "none" | "ambiguous" {
  const list = followUps(ctx.document);
  for (const id of preferred) {
    const match = list.find((s) => s.id === id);
    if (match) return match;
  }
  if (list.length === 1) return list[0];
  return list.length ? "ambiguous" : "none";
}

function askForSection(
  state: ConversationState,
  ctx: ConversationContext,
  pending: "read" | "book",
): Transition {
  const labels = followUps(ctx.document).map((s) => titleOf(s, ctx.language));
  return say(state, ctx, STRINGS[ctx.language].prompts.chooseSection(labels), {
    phase: "choosing-section",
    options: labels,
    pending,
  });
}

function readSection(
  state: ConversationState,
  ctx: ConversationContext,
  section: DocumentSection,
): Transition {
  const p = STRINGS[ctx.language].prompts;
  const own = section.body[ctx.language];
  let utterances: Utterance[];
  if (own) utterances = [{ text: own, lang: ctx.language }];
  else if (section.body.en)
    utterances = [
      { text: p.notTranslated(titleOf(section, ctx.language)), lang: ctx.language },
      { text: section.body.en, lang: "en" },
    ];
  else return say(state, ctx, p.sectionUnavailable, IDLE);
  return {
    state: { ...state, ...IDLE, sectionId: section.id, messages: utterances },
    effects: [
      { type: "focusSection", sectionId: section.id },
      { type: "speak", utterances, rate: NORMAL_RATE },
    ],
  };
}

function loadSlotsFor(
  state: ConversationState,
  ctx: ConversationContext,
  clinician: Clinician,
  lead = "",
): Transition {
  const text = `${lead ? `${lead} ` : ""}${STRINGS[ctx.language].prompts.loadingSlots(clinician.name)}`;
  const t = say(state, ctx, text, {
    phase: "loading-slots",
    options: [],
    clinicianId: clinician.id,
    slots: [],
    selectedSlotId: undefined,
    pending: undefined,
  });
  t.effects.push({ type: "loadSlots", clinicianId: clinician.id });
  return t;
}

function startBooking(
  state: ConversationState,
  ctx: ConversationContext,
  section: DocumentSection,
): Transition {
  const p = STRINGS[ctx.language].prompts;
  const next = { ...state, sectionId: section.id };
  const linked = clinicianOf(ctx, section.clinicianId);
  if (linked) return loadSlotsFor(next, ctx, linked);
  const { clinicians } = ctx.document;
  if (!clinicians.length) return say(next, ctx, p.noClinician, IDLE);
  const labels = clinicians.map((c) => `${c.name}, ${c.clinic}`);
  return say(next, ctx, p.chooseClinician(labels), {
    phase: "choosing-clinician",
    options: labels,
    pending: undefined,
  });
}

function selectSlot(state: ConversationState, ctx: ConversationContext, index: number): Transition {
  const S = STRINGS[ctx.language];
  const slot = state.slots[index - 1];
  const clinician = clinicianOf(ctx, state.clinicianId);
  if (!slot) return say(state, ctx, S.prompts.invalidChoice(state.slots.length));
  if (!clinician) return say(state, ctx, S.prompts.noClinician, IDLE);
  const when = formatSlotTime(slot.start, clinician.timeZone, S.locale);
  return say(state, ctx, S.prompts.confirm(clinician.name, clinician.clinic, when), {
    phase: "confirming",
    options: [],
    selectedSlotId: slot.id,
  });
}

function notUnderstood(state: ConversationState, ctx: ConversationContext): Transition {
  const hints = STRINGS[ctx.language].prompts.notUnderstood;
  const hint =
    state.phase === "confirming"
      ? hints.confirming
      : state.phase.startsWith("choosing")
        ? hints.choosing
        : hints.idle;
  return say(state, ctx, hint);
}

function handleIntent(
  state: ConversationState,
  ctx: ConversationContext,
  intent: Intent,
): Transition {
  const p = STRINGS[ctx.language].prompts;
  switch (intent.type) {
    case "read": {
      const section = resolveFollowUp(ctx, [ctx.sectionId]);
      if (section === "none") return say(state, ctx, p.noFollowUp, IDLE);
      if (section === "ambiguous") return askForSection(state, ctx, "read");
      return readSection(state, ctx, section);
    }
    case "repeat": {
      if (!state.messages.length) return say(state, ctx, p.nothingToRepeat);
      return { state, effects: [{ type: "speak", utterances: state.messages, rate: SLOW_RATE }] };
    }
    case "book": {
      // "Book that appointment": prefer the section just read, then the one open in the reader.
      const section = resolveFollowUp(ctx, [state.sectionId, ctx.sectionId]);
      if (section === "none") return say(state, ctx, p.noFollowUp, IDLE);
      if (section === "ambiguous") return askForSection(state, ctx, "book");
      return startBooking(state, ctx, section);
    }
    case "choose": {
      if (state.phase === "choosing-section") {
        const section = followUps(ctx.document)[intent.index - 1];
        if (!section) return say(state, ctx, p.invalidChoice(state.options.length));
        return state.pending === "book"
          ? startBooking(state, ctx, section)
          : readSection(state, ctx, section);
      }
      if (state.phase === "choosing-clinician") {
        const clinician = ctx.document.clinicians[intent.index - 1];
        if (!clinician) return say(state, ctx, p.invalidChoice(state.options.length));
        return loadSlotsFor(state, ctx, clinician);
      }
      if (state.phase === "choosing-slot" || state.phase === "confirming")
        return selectSlot(state, ctx, intent.index);
      return notUnderstood(state, ctx);
    }
    case "confirm": {
      if (state.phase !== "confirming") return notUnderstood(state, ctx);
      const slot = state.slots.find((s) => s.id === state.selectedSlotId);
      const clinician = clinicianOf(ctx, state.clinicianId);
      if (!slot || !clinician || !state.sectionId) return say(state, ctx, p.slotsFailed, IDLE);
      const request: BookingRequest = {
        documentId: ctx.document.id,
        sectionId: state.sectionId,
        clinicianId: clinician.id,
        slotId: slot.id,
        slotStart: slot.start,
        timeZone: clinician.timeZone,
        language: ctx.language,
      };
      const t = say(state, ctx, p.sending, { phase: "submitting" });
      t.effects.push({ type: "book", request });
      return t;
    }
    case "change": {
      const clinician = clinicianOf(ctx, state.clinicianId);
      if ((state.phase === "confirming" || state.phase === "choosing-slot") && clinician)
        return loadSlotsFor(state, ctx, clinician);
      return notUnderstood(state, ctx);
    }
    case "cancel": {
      if (state.phase === "idle") return { state, effects: [{ type: "stopSpeech" }] };
      return say(state, ctx, p.cancelled, IDLE);
    }
    case "unknown":
      return notUnderstood(state, ctx);
  }
}

export function reduce(
  state: ConversationState,
  event: ConversationEvent,
  ctx: ConversationContext,
): Transition {
  const p = STRINGS[ctx.language].prompts;
  const unchanged: Transition = { state, effects: [] };
  switch (event.type) {
    case "utterance":
    case "intent": {
      // Ignore everything while a request is in flight, including repeated "confirm" events.
      if (state.phase === "submitting") return unchanged;
      const intent = event.type === "intent" ? event.intent : parseIntent(event.text);
      return handleIntent(state, ctx, intent);
    }
    case "slotsLoaded": {
      if (state.phase !== "loading-slots" || event.clinicianId !== state.clinicianId)
        return unchanged;
      const clinician = clinicianOf(ctx, state.clinicianId);
      if (!clinician) return say(state, ctx, p.noClinician, IDLE);
      const slots = event.slots
        .filter((s) => s.clinicianId === clinician.id)
        .sort((a, b) => a.start.localeCompare(b.start));
      if (!slots.length) return say(state, ctx, p.noSlots(clinician.name, clinician.clinic), IDLE);
      const labels = slots.map((s) =>
        formatSlotTime(s.start, clinician.timeZone, STRINGS[ctx.language].locale),
      );
      return say(state, ctx, p.offerSlots(labels), {
        phase: "choosing-slot",
        options: labels,
        slots,
      });
    }
    case "slotsFailed": {
      if (state.phase !== "loading-slots" || event.clinicianId !== state.clinicianId)
        return unchanged;
      return say(state, ctx, p.slotsFailed, IDLE);
    }
    case "bookResult": {
      if (state.phase !== "submitting") return unchanged;
      const result = event.result;
      if (result.ok) return say(state, ctx, p.sent, IDLE);
      const clinician = clinicianOf(ctx, state.clinicianId);
      if (result.reason === "unavailable" && clinician)
        return loadSlotsFor(state, ctx, clinician, p.slotTaken);
      return say(state, ctx, p.bookFailed, { phase: "confirming" });
    }
    case "reset":
      if (state.phase === "submitting") return unchanged;
      return { state: initialState(ctx), effects: [{ type: "stopSpeech" }] };
  }
}
