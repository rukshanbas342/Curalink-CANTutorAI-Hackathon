// Interface languages and spoken languages.
//
// Interface language = the language CuraLink's menus, buttons and messages are shown in.
// Spoken languages   = the languages a patient can talk with a doctor in (used to filter doctors).
// The two are deliberately separate: a patient may read French but speak Punjabi and Hindi.
//
// To add an interface language:
//   1. Add an entry to INTERFACE_LANGUAGES below.
//   2. Copy messages/en.ts to messages/<code>.ts and translate every value.
//   3. Register it in messages/index.ts.
// TypeScript reports any key the new file is missing.

export type InterfaceLanguage = "en" | "fr" | "es" | "pa" | "hi" | "ta";

export type LanguageInfo = {
  code: string;
  /** English name, used to match the doctor directory ("English · French"). */
  englishName: string;
  /** Name in the language's own writing system, e.g. ਪੰਜਾਬੀ. */
  nativeName: string;
  /** BCP 47 locale for speech synthesis and recognition. */
  speechLocale: string;
  dir: "ltr" | "rtl";
  /** Overrides for names the browser gets wrong (Intl calls "zh" Chinese; the directory says Mandarin). */
  names?: Partial<Record<InterfaceLanguage, string>>;
};

export const INTERFACE_LANGUAGES: Record<InterfaceLanguage, LanguageInfo> = {
  en: {
    code: "en",
    englishName: "English",
    nativeName: "English",
    speechLocale: "en-CA",
    dir: "ltr",
  },
  fr: {
    code: "fr",
    englishName: "French",
    nativeName: "Français",
    speechLocale: "fr-CA",
    dir: "ltr",
  },
  es: {
    code: "es",
    englishName: "Spanish",
    nativeName: "Español",
    speechLocale: "es-US",
    dir: "ltr",
  },
  pa: {
    code: "pa",
    englishName: "Punjabi",
    nativeName: "ਪੰਜਾਬੀ",
    speechLocale: "pa-IN",
    dir: "ltr",
  },
  hi: { code: "hi", englishName: "Hindi", nativeName: "हिन्दी", speechLocale: "hi-IN", dir: "ltr" },
  ta: { code: "ta", englishName: "Tamil", nativeName: "தமிழ்", speechLocale: "ta-IN", dir: "ltr" },
};

export const INTERFACE_LANGUAGE_CODES = Object.keys(INTERFACE_LANGUAGES) as InterfaceLanguage[];

/** Languages a patient can choose as "languages I speak". Superset of interface languages. */
export const SPOKEN_LANGUAGES: LanguageInfo[] = [
  ...Object.values(INTERFACE_LANGUAGES),
  {
    code: "zh",
    englishName: "Mandarin",
    nativeName: "普通话",
    speechLocale: "zh-CN",
    dir: "ltr",
    names: { en: "Mandarin", fr: "Mandarin", es: "Mandarín", pa: "ਮੈਂਡਰਿਨ", hi: "मंदारिन" },
  },
  { code: "ar", englishName: "Arabic", nativeName: "العربية", speechLocale: "ar", dir: "rtl" },
  { code: "ta", englishName: "Tamil", nativeName: "தமிழ்", speechLocale: "ta-IN", dir: "ltr" },
  { code: "ur", englishName: "Urdu", nativeName: "اردو", speechLocale: "ur-PK", dir: "rtl" },
];

export const findSpokenLanguage = (code: string) => SPOKEN_LANGUAGES.find((l) => l.code === code);

export const isInterfaceLanguage = (code: string): code is InterfaceLanguage =>
  code in INTERFACE_LANGUAGES;

/** A language's name as written in the current interface language, e.g. "pendjabi" in French. */
export function languageName(code: string, inLanguage: InterfaceLanguage): string {
  const override = findSpokenLanguage(code)?.names?.[inLanguage];
  if (override) return override;
  try {
    const name = new Intl.DisplayNames([inLanguage], { type: "language" }).of(code);
    if (name && name !== code) return name.charAt(0).toLocaleUpperCase(inLanguage) + name.slice(1);
  } catch {
    /* Older browsers: fall through to the stored names. */
  }
  const info = findSpokenLanguage(code);
  return inLanguage === "en" ? info?.englishName || code : info?.nativeName || code;
}

/** "English, French and Hindi" / "English or French" in the given locale. */
export function formatList(
  items: string[],
  locale: string,
  type: "conjunction" | "disjunction" = "conjunction",
) {
  // Intl.ListFormat is ES2021; the project's TypeScript lib is ES2020, so reach it untyped.
  const ListFormat = (
    Intl as unknown as {
      ListFormat?: new (l: string, o: { type: string }) => { format: (i: string[]) => string };
    }
  ).ListFormat;
  return ListFormat ? new ListFormat(locale, { type }).format(items) : items.join(", ");
}
