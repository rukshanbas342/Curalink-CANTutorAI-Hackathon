// Turns a transcript into an intent with simple keyword rules (English and French).
// No AI is involved, so behaviour is predictable and testable.
import type { Intent } from "./types.ts";

/** Lowercase, strip accents and punctuation: "Répète, s'il-te-plaît!" -> "repete s il te plait". */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const KEYWORDS = {
  change: ["change", "changer", "different", "another", "other time", "autre", "modifier"],
  cancel: [
    "cancel",
    "stop",
    "no",
    "never mind",
    "nevermind",
    "annule",
    "annuler",
    "non",
    "arrete",
    "arreter",
  ],
  confirm: [
    "confirm",
    "yes",
    "send",
    "confirme",
    "confirmer",
    "oui",
    "envoie",
    "envoyer",
    "d accord",
  ],
  repeat: ["repeat", "again", "slower", "slowly", "repete", "repeter", "encore", "lentement"],
  read: ["read", "instructions", "lis", "lire", "lisez", "consignes"],
  book: ["book", "schedule", "appointment", "reserve", "reserver", "rendez vous"],
};

// Any of these blocks a confirmation, e.g. "don't send" or "n'envoie pas".
const NEGATIONS = ["don t", "do not", "not", "never", "ne", "n", "pas"];

const NUMBERS: Record<string, number> = {
  "1": 1,
  one: 1,
  first: 1,
  un: 1,
  une: 1,
  premier: 1,
  premiere: 1,
  "2": 2,
  two: 2,
  second: 2,
  seconde: 2,
  deux: 2,
  deuxieme: 2,
  "3": 3,
  three: 3,
  third: 3,
  trois: 3,
  troisieme: 3,
  "4": 4,
  four: 4,
  fourth: 4,
  quatre: 4,
  quatrieme: 4,
  "5": 5,
  five: 5,
  fifth: 5,
  cinq: 5,
  cinquieme: 5,
  "6": 6,
  six: 6,
  sixth: 6,
  sixieme: 6,
};

export function parseIntent(text: string): Intent {
  const t = normalize(text);
  const padded = ` ${t} `;
  const has = (words: string[]) => words.some((w) => padded.includes(` ${w} `));
  if (!t) return { type: "unknown", text };
  if (has(KEYWORDS.change)) return { type: "change" };
  if (has(KEYWORDS.cancel)) return { type: "cancel" };
  if (has(KEYWORDS.confirm) && !has(NEGATIONS)) return { type: "confirm" };
  if (has(KEYWORDS.repeat)) return { type: "repeat" };
  if (has(KEYWORDS.read)) return { type: "read" };
  if (has(KEYWORDS.book)) return { type: "book" };
  const number = t.split(" ").find((word) => word in NUMBERS);
  if (number) return { type: "choose", index: NUMBERS[number] };
  return { type: "unknown", text };
}

/**
 * Speech engines sometimes report the same final phrase twice.
 * Returns false for a repeat of the previous phrase within `windowMs`.
 */
export function createRepeatFilter(windowMs = 2000, now: () => number = Date.now) {
  let last = "";
  let at = -Infinity;
  return (text: string) => {
    const n = normalize(text);
    const time = now();
    if (n && n === last && time - at < windowMs) return false;
    last = n;
    at = time;
    return true;
  };
}
