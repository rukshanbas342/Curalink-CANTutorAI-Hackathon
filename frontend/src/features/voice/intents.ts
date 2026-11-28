// Turns a transcript into an intent with simple keyword rules (English, French and Tamil).
// No AI is involved, so behaviour is predictable and testable. All languages are checked
// together, so mixed speech ("appointment book pannunga") also works.
import type { Intent } from "./types.ts";

/**
 * Lowercase, strip Latin accents and punctuation, keep letters of every script:
 * "Répète, s'il-te-plaît!" -> "repete s il te plait". Tamil vowel signs are kept.
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/(\p{Script=Latin})\p{M}+/gu, "$1")
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, " ")
    .trim();
}

// Latin-script keywords match whole words or phrases. Tamil keywords match the start of a
// word, because Tamil adds suffixes: "படி" (read) also matches "படியுங்கள்" (please read).
const KEYWORDS = {
  change: [
    "change",
    "changer",
    "different",
    "another",
    "other time",
    "autre",
    "modifier",
    "மாற்று",
    "மாத்து",
    "வேறு",
  ],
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
    "ரத்து",
    "வேண்டாம்",
    "இல்லை",
    "நிறுத்து",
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
    "ஆம்",
    "ஆமா",
    "உறுதி",
    "சரி",
    "அனுப்பு",
  ],
  repeat: [
    "repeat",
    "again",
    "slower",
    "slowly",
    "repete",
    "repeter",
    "encore",
    "lentement",
    "மீண்டும்",
    "மறுபடி",
    "மெதுவா",
  ],
  read: ["read", "instructions", "lis", "lire", "lisez", "consignes", "படி", "வாசி", "வழிமுறை"],
  book: [
    "book",
    "schedule",
    "appointment",
    "reserve",
    "reserver",
    "rendez vous",
    "முன்பதிவு",
    "பதிவு",
    "சந்திப்பு",
  ],
};

// Any of these blocks a confirmation, e.g. "don't send", "n'envoie pas", "அனுப்பக் கூடாது".
const NEGATIONS = ["don t", "do not", "not", "never", "ne", "n", "pas", "கூடாது", "மாட்டேன்", "வேண்டாம்"];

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

// Tamil number stems: ஒன்று/ஒன்றாவது, முதல்/முதலாவது, இரண்டு/ரெண்டு/இரண்டாவது, ...
const TAMIL_NUMBERS: [string, number][] = [
  ["ஒன்ற", 1],
  ["முதல", 1],
  ["இரண்ட", 2],
  ["ரெண்ட", 2],
  ["மூன்ற", 3],
  ["நான்க", 4],
  ["நாலு", 4],
  ["ஐந்த", 5],
  ["அஞ்சு", 5],
];

const isLatin = (word: string) => /^[\p{Script=Latin}\p{N} ]+$/u.test(word);
const prepare = (words: string[]) => words.map(normalize);
const LISTS = Object.fromEntries(
  Object.entries(KEYWORDS).map(([k, v]) => [k, prepare(v)]),
) as Record<keyof typeof KEYWORDS, string[]>;
const NEGATION_LIST = prepare(NEGATIONS);
const TAMIL_NUMBER_LIST = TAMIL_NUMBERS.map(([stem, n]) => [normalize(stem), n] as const);

export function parseIntent(text: string): Intent {
  const t = normalize(text);
  if (!t) return { type: "unknown", text };
  const padded = ` ${t} `;
  const tokens = t.split(" ");
  const has = (words: string[]) =>
    words.some((w) =>
      isLatin(w) ? padded.includes(` ${w} `) : tokens.some((token) => token.startsWith(w)),
    );
  if (has(LISTS.change)) return { type: "change" };
  if (has(LISTS.cancel)) return { type: "cancel" };
  if (has(LISTS.confirm) && !has(NEGATION_LIST)) return { type: "confirm" };
  if (has(LISTS.repeat)) return { type: "repeat" };
  if (has(LISTS.read)) return { type: "read" };
  if (has(LISTS.book)) return { type: "book" };
  for (const token of tokens) {
    if (token in NUMBERS) return { type: "choose", index: NUMBERS[token] };
    const tamil = TAMIL_NUMBER_LIST.find(([stem]) => token.startsWith(stem));
    if (tamil) return { type: "choose", index: tamil[1] };
  }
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
