import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";
import { TrustedResources } from "./TrustedResources";

export function CarePlanPage({
  onStartCheckin,
  onListen,
  onFindDoctor,
}: {
  onStartCheckin: () => void;
  /** Open the discharge summary in the document reader. */
  onListen: () => void;
  onFindDoctor: () => void;
}) {
  const { t } = useI18n();
  const steps = [
    [t("plan.step1Title"), t("plan.step1")],
    [t("plan.step2Title"), t("plan.step2")],
    [t("plan.step3Title"), t("plan.step3")],
  ];
  return (
    <div className="grid md:grid-cols-[1.5fr_1fr] gap-6">
      <section className={`${panel} p-6 md:p-8`}>
        <span className="text-sm text-teal-800 font-semibold uppercase">{t("plan.eyebrow")}</span>
        <h2 className="text-2xl font-semibold mt-3">{t("plan.title")}</h2>
        <p className="text-base text-slate-600 leading-7 mt-3">{t("plan.intro")}</p>
        <button
          onClick={onListen}
          className={`${button} border border-teal-200 text-teal-900 mt-4`}
        >
          <Icon name="volume" />
          {t("plan.listen")}
        </button>
        <ol>
          {steps.map(([title, text], i) => (
            <li key={title} className="flex gap-4 border-t border-slate-100 pt-5 mt-5">
              <span className="w-8 h-8 shrink-0 rounded-full bg-teal-50 text-teal-800 flex items-center justify-center">
                {i + 1}
              </span>
              <div className="min-w-0">
                <h3 className="font-semibold text-lg">{title}</h3>
                <p className="text-base text-slate-600 leading-7 mt-2">{text}</p>
                {i === 2 && (
                  <button onClick={onFindDoctor} className={`${button} text-teal-800 !px-0 mt-1`}>
                    {t("appt.findCta")}
                    <Icon name="arrow" className="!w-4 !h-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
      <aside className={`${panel} p-6 h-fit`}>
        <Icon name="people" className="text-teal-800" />
        <h2 className="text-xl font-semibold mt-4">{t("plan.notAlone")}</h2>
        <p className="text-base text-slate-600 leading-7 mt-3">{t("plan.team")}</p>
        <p className="text-sm text-slate-600 mt-4 leading-6">{t("plan.help")}</p>
        <button onClick={onStartCheckin} className={`${button} bg-teal-800 text-white mt-5 w-full`}>
          {t("plan.tryCheckin")}
        </button>
      </aside>
      <TrustedResources />
    </div>
  );
}
