// Doctor directory helpers: derive structured fields from the existing doctor data
// (src/data/doctors.ts is not changed) and search/filter by name, specialty and language.
import { doctors as rawDoctors, type Doctor } from "../data/doctors";
import { SPOKEN_LANGUAGES, type InterfaceLanguage } from "../i18n/languages";
import type { MessageKey } from "../i18n/messages";

export type DirectoryDoctor = Doctor & {
  id: string;
  /** ISO codes of spoken languages, e.g. ["en", "fr"]. */
  languageCodes: string[];
  specialtyKey: MessageKey;
};

const SPECIALTY_KEYS: Record<string, MessageKey> = {
  "Family medicine": "doctors.specialtyFamily",
  Cardiology: "doctors.specialtyCardiology",
  "Internal medicine": "doctors.specialtyInternal",
};

/** Map a directory language label ("Mandarin", "French") to a code. */
export function languageCodeFromName(name: string): string | undefined {
  const n = name.trim().toLowerCase();
  return SPOKEN_LANGUAGES.find(
    (l) => l.englishName.toLowerCase() === n || l.nativeName.toLowerCase() === n,
  )?.code;
}

export function toDirectoryDoctor(doctor: Doctor): DirectoryDoctor {
  return {
    ...doctor,
    id: doctor.initials.toLowerCase() + "-" + doctor.name.replace(/\W+/g, "-").toLowerCase(),
    languageCodes: doctor.language
      .split("·")
      .map((part) => languageCodeFromName(part) ?? part.trim().toLowerCase())
      .filter(Boolean),
    specialtyKey: SPECIALTY_KEYS[doctor.specialty] ?? "doctors.specialtyFamily",
  };
}

export const directory: DirectoryDoctor[] = rawDoctors.map(toDirectoryDoctor);

/** Every specialty in the directory, in directory order. */
export const directorySpecialties = [...new Set(directory.map((d) => d.specialty))];

/** Every language spoken in the directory plus every language a patient may choose. */
export const filterableLanguages = [
  ...new Set([
    ...SPOKEN_LANGUAGES.map((l) => l.code),
    ...directory.flatMap((d) => d.languageCodes),
  ]),
];

export type DoctorQuery = {
  text: string;
  specialties: string[];
  /** Match doctors who speak ANY of these languages. Empty = no language filter. */
  languages: string[];
};

/** Lowercase and strip Latin accents only (Gurmukhi/Devanagari vowel signs must stay). */
export const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function searchDoctors(
  list: DirectoryDoctor[],
  query: DoctorQuery,
  helpers: {
    t: (key: MessageKey) => string;
    nameOf: (code: string) => string;
    uiLanguage: InterfaceLanguage;
  },
): DirectoryDoctor[] {
  const tokens = normalize(query.text).split(/\s+/).filter(Boolean);
  return list.filter((doctor) => {
    if (query.specialties.length && !query.specialties.includes(doctor.specialty)) return false;
    if (query.languages.length && !doctor.languageCodes.some((c) => query.languages.includes(c)))
      return false;
    if (!tokens.length) return true;
    // Searchable text: name, specialty (English and translated), and each spoken
    // language in English, in its own script, and in the current interface language.
    const languageWords = doctor.languageCodes.flatMap((code) => {
      const info = SPOKEN_LANGUAGES.find((l) => l.code === code);
      return [info?.englishName ?? code, info?.nativeName ?? "", helpers.nameOf(code)];
    });
    const haystack = normalize(
      [doctor.name, doctor.specialty, helpers.t(doctor.specialtyKey), ...languageWords].join(" "),
    );
    return tokens.every((token) => haystack.includes(token));
  });
}

/** The directory doctor a patient named ("Sarah Chen", "Dr. Chen", "doctor lee"), if exactly one matches. */
export function findDoctorByName(spoken: string | undefined): DirectoryDoctor | undefined {
  if (!spoken) return undefined;
  const words = spoken
    .toLowerCase()
    .replace(/\b(dr|doctor|docteur|doctora)\b\.?/g, " ")
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length > 1);
  const matches = directory.filter((d) => {
    const parts = d.name
      .toLowerCase()
      .replace(/^dr\.?\s+/, "")
      .split(/\s+/);
    return words.length > 0 && words.every((w) => parts.some((p) => p.startsWith(w)));
  });
  return matches.length === 1 ? matches[0] : undefined;
}
