// Interface-language state for the patient app.
//
//   <I18nProvider>…</I18nProvider>          wraps the patient experience
//   const { t, language, setLanguage } = useI18n();
//   t("app.greeting", { name: "Margaret" })
//
// The choice is saved in localStorage and applied to <html lang dir> so screen readers
// pronounce text in the right language.
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  INTERFACE_LANGUAGES,
  isInterfaceLanguage,
  languageName,
  type InterfaceLanguage,
} from "./languages";
import { messages, type MessageKey } from "./messages";

const STORAGE_KEY = "curalink-interface-language";

export type TranslateFn = (key: MessageKey, values?: Record<string, string | number>) => string;

export function format(template: string, values?: Record<string, string | number>) {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, name) =>
    name in values ? String(values[name]) : match,
  );
}

/** Translate outside React (e.g. in the Voice OS intent executor). */
export function translate(language: InterfaceLanguage): TranslateFn {
  return (key, values) => format(messages[language][key] ?? messages.en[key] ?? key, values);
}

type I18nValue = {
  language: InterfaceLanguage;
  setLanguage: (language: InterfaceLanguage) => void;
  t: TranslateFn;
  /** Name of any language code, written in the current interface language. */
  nameOf: (code: string) => string;
  /** BCP 47 locale for dates, numbers and speech, e.g. "pa-IN". */
  locale: string;
};

const I18nContext = createContext<I18nValue | null>(null);

function initialLanguage(fallback: InterfaceLanguage): InterfaceLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && isInterfaceLanguage(saved)) return saved;
  } catch {
    /* Storage can be unavailable in private browsing. */
  }
  return fallback;
}

export function I18nProvider({
  children,
  defaultLanguage = "en",
}: {
  children: ReactNode;
  defaultLanguage?: InterfaceLanguage;
}) {
  const [language, setLanguageState] = useState<InterfaceLanguage>(() =>
    initialLanguage(defaultLanguage),
  );
  const setLanguage = useCallback((next: InterfaceLanguage) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* Not fatal: the choice still applies for this session. */
    }
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    const previous = { lang: root.lang, dir: root.dir };
    root.lang = INTERFACE_LANGUAGES[language].code;
    root.dir = INTERFACE_LANGUAGES[language].dir;
    return () => {
      root.lang = previous.lang;
      root.dir = previous.dir;
    };
  }, [language]);
  const value = useMemo<I18nValue>(
    () => ({
      language,
      setLanguage,
      t: translate(language),
      nameOf: (code) => languageName(code, language),
      locale: INTERFACE_LANGUAGES[language].speechLocale,
    }),
    [language, setLanguage],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
