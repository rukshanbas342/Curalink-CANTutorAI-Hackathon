// Trusted healthcare resources on the Care plan page: clinician-approved public websites,
// described in the patient's language, with read-aloud and a link to the original source.
import { useEffect, useState } from "react";
import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { trustedResources } from "../../data/trustedResources";
import { useI18n } from "../../i18n/I18nProvider";

export function TrustedResources() {
  const { t, language, locale } = useI18n();
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(null);
  };
  useEffect(() => stop, []);
  useEffect(stop, [language]);

  const listen = (id: string, text: string, lang: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    utterance.onend = () => setPlaying((p) => (p === id ? null : p));
    utterance.onerror = () => setPlaying((p) => (p === id ? null : p));
    setPlaying(id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <section aria-labelledby="trusted-resources" className={`${panel} p-6 md:p-8 md:col-span-2`}>
      <h2 id="trusted-resources" className="text-xl font-semibold flex items-center gap-2">
        <Icon name="shield" className="text-teal-800" />
        {t("resources.title")}
      </h2>
      <p className="text-base text-slate-600 leading-7 mt-2">{t("resources.intro")}</p>
      <ul className="mt-2">
        {trustedResources.map((r) => {
          const translated = r.description[language];
          const text = translated ?? r.description.en ?? "";
          const textLang = translated ? language : "en";
          const isPlaying = playing === r.id;
          return (
            <li key={r.id} className="border-t border-slate-100 pt-5 mt-5">
              <p className="text-sm text-teal-800 font-medium">{r.publisher}</p>
              <h3 lang="en" className="text-lg font-semibold mt-1">
                {r.title}
              </h3>
              <p lang={textLang} className="text-base text-slate-700 leading-7 mt-2">
                {text}
              </p>
              {textLang !== "en" && (
                <p className="text-xs text-amber-900 bg-amber-50 rounded-md px-2 py-1 mt-2 inline-block">
                  {t("resources.translationNote")}
                </p>
              )}
              <p className="text-sm text-slate-600 mt-2 flex items-center gap-1.5">
                <Icon name="check" className="!w-4 !h-4 text-teal-800" />
                {t("resources.approvedBy", { name: r.approvedBy })}
              </p>
              <p className="text-xs text-slate-500 mt-1 leading-5">
                {r.analysis
                  ? `Advance Labs · ${r.analysis.summary}`
                  : t("resources.analysisPending")}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${button} bg-teal-700 text-white`}
                >
                  {t("resources.open")}
                  <span className="sr-only"> {t("resources.newTab")}</span>
                  <Icon name="arrow" className="!w-4 !h-4" />
                </a>
                <button
                  aria-pressed={isPlaying}
                  onClick={() =>
                    isPlaying ? stop() : listen(r.id, text, translated ? locale : "en-CA")
                  }
                  className={`${button} border border-teal-200 text-teal-900`}
                >
                  <Icon name={isPlaying ? "stop" : "play"} />
                  {isPlaying ? t("resources.stop") : t("resources.listen")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-slate-600 leading-6 mt-6 border-t border-slate-100 pt-4">
        {t("resources.sourceLanguage")}
      </p>
    </section>
  );
}
