// Simulated-transcript tests for the voice conversation. No microphone or speaker is used.
// Run: pnpm test:voice
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import {
  initialState,
  reduce,
  SLOW_RATE,
  type ConversationContext,
  type ConversationEvent,
  type ConversationState,
  type Effect,
} from "./conversation.ts";
import { sampleDocument, sampleSlots } from "./fixtures.ts";
import { createRepeatFilter, parseIntent } from "./intents.ts";
import { splitSentences } from "./speech.ts";
import type { DischargeDocument, VoiceLanguage } from "./types.ts";

function session(language: VoiceLanguage = "en", document: DischargeDocument = sampleDocument) {
  const ctx: ConversationContext = { document, language };
  let state: ConversationState = initialState(ctx);
  const log: Effect[] = [];
  const send = (event: ConversationEvent | string) => {
    const e: ConversationEvent =
      typeof event === "string" ? { type: "utterance", text: event } : event;
    const t = reduce(state, e, ctx);
    state = t.state;
    log.push(...t.effects);
    return t.effects;
  };
  const spoken = (effects: Effect[]) =>
    effects.flatMap((e) => (e.type === "speak" ? e.utterances.map((u) => u.text) : [])).join(" ");
  return {
    ctx,
    send,
    spoken,
    log,
    get state() {
      return state;
    },
  };
}

const followUp = sampleDocument.sections.find((s) => s.id === "follow-up")!;

/** Runs the flow up to the confirmation read-back. */
function toConfirmation(language: VoiceLanguage = "en") {
  const s = session(language);
  s.send(language === "en" ? "Read my follow-up instructions" : "Lis mes instructions de suivi");
  s.send(language === "en" ? "Book that appointment" : "Réserve ce rendez-vous");
  s.send({ type: "slotsLoaded", clinicianId: "dr-chen", slots: sampleSlots });
  const effects = s.send(language === "en" ? "the first one" : "la première");
  return { s, readback: s.spoken(effects) };
}

describe("intents", () => {
  const cases: [string, string][] = [
    ["Read my follow-up instructions", "read"],
    ["Lis mes instructions de suivi", "read"],
    ["Repeat that more slowly", "repeat"],
    ["Répète plus lentement", "repeat"],
    ["Book that appointment", "book"],
    ["Réserve ce rendez-vous", "book"],
    ["Yes, confirm", "confirm"],
    ["Oui, confirmer", "confirm"],
    ["Change the time", "change"],
    ["Cancel", "cancel"],
    ["Non", "cancel"],
  ];
  for (const [text, type] of cases)
    test(`"${text}" -> ${type}`, () => assert.equal(parseIntent(text).type, type));

  test("ordinals in both languages", () => {
    assert.deepEqual(parseIntent("option two"), { type: "choose", index: 2 });
    assert.deepEqual(parseIntent("la deuxième"), { type: "choose", index: 2 });
    assert.deepEqual(parseIntent("the first one"), { type: "choose", index: 1 });
  });

  test("negated confirmation is never a confirm", () => {
    for (const text of ["don't send it", "do not confirm", "n'envoie pas"])
      assert.notEqual(parseIntent(text).type, "confirm", text);
  });

  test("repeat filter drops duplicate recognition events", () => {
    let now = 0;
    const accept = createRepeatFilter(2000, () => now);
    assert.equal(accept("Confirm"), true);
    now = 300;
    assert.equal(accept("confirm."), false);
    now = 3000;
    assert.equal(accept("confirm"), true);
  });
});

describe("reading", () => {
  test("reads the follow-up section verbatim in English", () => {
    const s = session("en");
    const effects = s.send("Read my follow-up instructions");
    const speak = effects.find((e) => e.type === "speak");
    assert.ok(speak && speak.type === "speak");
    assert.deepEqual(speak.utterances, [{ text: followUp.body.en, lang: "en" }]);
    assert.ok(effects.some((e) => e.type === "focusSection" && e.sectionId === "follow-up"));
  });

  test("reads the reviewed French text verbatim", () => {
    const s = session("fr");
    const effects = s.send("Lis mes instructions de suivi");
    assert.equal(s.spoken(effects), followUp.body.fr);
  });

  test("falls back to English with a notice when no reviewed translation exists", () => {
    const doc: DischargeDocument = {
      ...sampleDocument,
      sections: [{ ...followUp, body: { en: followUp.body.en } }],
    };
    const s = session("fr", doc);
    const speak = s.send("Lis mes instructions").find((e) => e.type === "speak");
    assert.ok(speak && speak.type === "speak");
    assert.equal(speak.utterances.length, 2);
    assert.equal(speak.utterances[0].lang, "fr");
    assert.deepEqual(speak.utterances[1], { text: followUp.body.en, lang: "en" });
  });

  test("repeat replays the same text more slowly", () => {
    const s = session("en");
    s.send("Read my follow-up instructions");
    const [speak] = s.send("Repeat that more slowly");
    assert.ok(speak.type === "speak");
    assert.equal(speak.rate, SLOW_RATE);
    assert.equal(speak.utterances[0].text, followUp.body.en);
  });

  test("asks the patient to choose when there are several follow-ups", () => {
    const second = {
      ...followUp,
      id: "follow-up-2",
      title: { en: "Cardiology follow-up" },
      body: { en: "See cardiology in 4 weeks." },
    };
    const s = session("en", { ...sampleDocument, sections: [followUp, second] });
    s.send("Read my follow-up instructions");
    assert.equal(s.state.phase, "choosing-section");
    assert.equal(s.state.options.length, 2);
    assert.equal(s.spoken(s.send("option 2")), "See cardiology in 4 weeks.");
  });
});

describe("booking", () => {
  test("loads slots for the clinician linked to the section just read", () => {
    const s = session("en");
    s.send("Read my follow-up instructions");
    const effects = s.send("Book that appointment");
    assert.ok(effects.some((e) => e.type === "loadSlots" && e.clinicianId === "dr-chen"));
    s.send({ type: "slotsLoaded", clinicianId: "dr-chen", slots: sampleSlots });
    assert.equal(s.state.phase, "choosing-slot");
    assert.equal(s.state.options.length, 2);
  });

  test("reads back clinician, clinic, exact date, time and time zone before sending", () => {
    const { s, readback } = toConfirmation("en");
    assert.equal(s.state.phase, "confirming");
    for (const part of [
      "Dr. Sarah Chen",
      "Maple Health Family Medicine Clinic",
      "Wednesday",
      "December 2, 2026",
      "10:30",
      "Eastern Standard Time",
    ])
      assert.ok(readback.includes(part), `missing "${part}" in: ${readback}`);
    assert.ok(!s.log.some((e) => e.type === "book"), "nothing is sent before confirmation");
  });

  test("French read-back uses French date and time zone", () => {
    const { readback } = toConfirmation("fr");
    for (const part of ["mercredi 2 décembre 2026", "10 h 30", "heure normale de l’Est"])
      assert.ok(readback.includes(part), `missing "${part}" in: ${readback}`);
  });

  test("only an explicit confirm sends, exactly once, and success is announced after", () => {
    const { s } = toConfirmation("en");
    s.send("don't send it yet");
    assert.equal(s.state.phase, "confirming");
    assert.ok(!s.log.some((e) => e.type === "book"));
    const effects = s.send("Confirm");
    const book = effects.filter((e) => e.type === "book");
    assert.equal(book.length, 1);
    assert.ok(book[0].type === "book");
    assert.deepEqual(book[0].request, {
      documentId: "demo-discharge-1",
      sectionId: "follow-up",
      clinicianId: "dr-chen",
      slotId: "slot-1",
      slotStart: "2026-12-02T15:30:00Z",
      timeZone: "America/Toronto",
      language: "en",
    });
    assert.ok(!s.spoken(effects).includes("Your request was sent"));
    // Repeated recognition events while sending are ignored.
    assert.deepEqual(s.send("Confirm"), []);
    assert.deepEqual(s.send({ type: "intent", intent: { type: "confirm" } }), []);
    assert.equal(s.log.filter((e) => e.type === "book").length, 1);
    assert.equal(
      s.spoken(s.send({ type: "bookResult", result: { ok: true } })),
      "Your request was sent.",
    );
    assert.equal(s.state.phase, "idle");
  });

  test("a yes outside the confirmation step never books", () => {
    const s = session("en");
    s.send("Read my follow-up instructions");
    s.send("Book that appointment");
    s.send({ type: "slotsLoaded", clinicianId: "dr-chen", slots: sampleSlots });
    s.send("yes");
    assert.ok(!s.log.some((e) => e.type === "book"));
  });

  test("slot taken while sending: apologises, reloads and offers times again", () => {
    const { s } = toConfirmation("en");
    s.send("confirm");
    const effects = s.send({ type: "bookResult", result: { ok: false, reason: "unavailable" } });
    assert.ok(s.spoken(effects).startsWith("Sorry, that time is no longer available."));
    assert.ok(effects.some((e) => e.type === "loadSlots"));
    s.send({ type: "slotsLoaded", clinicianId: "dr-chen", slots: [sampleSlots[1]] });
    assert.equal(s.state.phase, "choosing-slot");
    assert.equal(s.state.options.length, 1);
    assert.ok(!s.spoken(s.log).includes("Your request was sent"));
  });

  test("booking error keeps the request for retry and says nothing was booked", () => {
    const { s } = toConfirmation("en");
    s.send("confirm");
    const effects = s.send({ type: "bookResult", result: { ok: false, reason: "error" } });
    assert.equal(s.state.phase, "confirming");
    assert.ok(s.spoken(effects).includes("Nothing was booked"));
  });

  test("change offers fresh times; cancel sends nothing", () => {
    const { s } = toConfirmation("en");
    assert.ok(s.send("change the time").some((e) => e.type === "loadSlots"));
    s.send({ type: "slotsLoaded", clinicianId: "dr-chen", slots: sampleSlots });
    s.send("option 2");
    assert.equal(s.state.selectedSlotId, "slot-2");
    assert.equal(s.spoken(s.send("cancel")), "Cancelled. Nothing was sent.");
    assert.equal(s.state.phase, "idle");
    assert.ok(!s.log.some((e) => e.type === "book"));
  });

  test("asks which clinician when none is linked", () => {
    const doc = { ...sampleDocument, sections: [{ ...followUp, clinicianId: undefined }] };
    const s = session("en", doc);
    s.send("Book that appointment");
    assert.equal(s.state.phase, "choosing-clinician");
    assert.ok(s.send("1").some((e) => e.type === "loadSlots" && e.clinicianId === "dr-chen"));
  });

  test("invalid option number re-asks without changing step", () => {
    const s = session("en");
    s.send("Book that appointment");
    s.send({ type: "slotsLoaded", clinicianId: "dr-chen", slots: sampleSlots });
    assert.equal(s.spoken(s.send("option 5")), "Please choose an option from 1 to 2.");
    assert.equal(s.state.phase, "choosing-slot");
  });

  test("late slot results for another clinician are ignored", () => {
    const s = session("en");
    s.send("Book that appointment");
    assert.deepEqual(
      s.send({ type: "slotsLoaded", clinicianId: "someone-else", slots: sampleSlots }),
      [],
    );
    assert.equal(s.state.phase, "loading-slots");
  });
});

describe("Tamil", () => {
  const cases: [string, string][] = [
    ["எனது பின்தொடர் வழிமுறைகளைப் படியுங்கள்", "read"],
    ["மெதுவாக மீண்டும் சொல்லுங்கள்", "repeat"],
    ["அந்தச் சந்திப்பை முன்பதிவு செய்யுங்கள்", "book"],
    ["appointment book pannunga", "book"],
    ["உறுதி", "confirm"],
    ["ஆம், அனுப்புங்கள்", "confirm"],
    ["நேரத்தை மாற்றுங்கள்", "change"],
    ["ரத்து செய்", "cancel"],
  ];
  for (const [text, type] of cases)
    test(`"${text}" -> ${type}`, () => assert.equal(parseIntent(text).type, type));

  test("Tamil ordinals", () => {
    assert.deepEqual(parseIntent("முதலாவது"), { type: "choose", index: 1 });
    assert.deepEqual(parseIntent("இரண்டாவது நேரம்"), { type: "choose", index: 2 });
  });

  test("'don't send' in Tamil is never a confirm", () => {
    assert.notEqual(parseIntent("அனுப்ப வேண்டாம்").type, "confirm");
    assert.notEqual(parseIntent("அனுப்பக் கூடாது").type, "confirm");
  });

  test("reads the Tamil text verbatim and reads back the date in Tamil", () => {
    const s = session("ta");
    assert.equal(s.spoken(s.send("எனது பின்தொடர் வழிமுறைகளைப் படி")), followUp.body.ta);
    s.send("அந்தச் சந்திப்பை முன்பதிவு செய்");
    s.send({ type: "slotsLoaded", clinicianId: "dr-chen", slots: sampleSlots });
    const readback = s.spoken(s.send("முதலாவது"));
    assert.equal(s.state.phase, "confirming");
    for (const part of ["Dr. Sarah Chen", "டிசம்பர்", "2026"])
      assert.ok(readback.includes(part), `missing "${part}" in: ${readback}`);
    const book = s.send("உறுதி").filter((e) => e.type === "book");
    assert.equal(book.length, 1);
    assert.equal(
      s.spoken(s.send({ type: "bookResult", result: { ok: true } })),
      "உங்கள் கோரிக்கை அனுப்பப்பட்டது.",
    );
  });

  test("an English-only section in Tamil mode says so, then reads the English", () => {
    const warning = sampleDocument.sections.find((x) => x.id === "warning-signs")!;
    const s = session("ta", { ...sampleDocument, sections: [{ ...warning, kind: "follow-up" }] });
    const speak = s.send("படி").find((e) => e.type === "speak");
    assert.ok(speak && speak.type === "speak");
    assert.equal(speak.utterances[0].lang, "ta");
    assert.deepEqual(speak.utterances[1], { text: warning.body.en, lang: "en" });
  });
});

test("long text is split at sentence ends, short text is kept whole", () => {
  assert.deepEqual(splitSentences("Book at 10:30 a.m. Eastern Time."), [
    "Book at 10:30 a.m. Eastern Time.",
  ]);
  const long = Array.from({ length: 8 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
  const chunks = splitSentences(long, 60);
  assert.ok(chunks.length > 1 && chunks.every((c) => c.length <= 60));
  assert.equal(chunks.join(" "), long);
});
