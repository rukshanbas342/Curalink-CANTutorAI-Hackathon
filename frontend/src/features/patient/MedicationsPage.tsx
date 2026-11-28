import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";

export function MedicationsPage({
  taken,
  onMedication,
  onListen,
}: {
  taken: boolean;
  onMedication: () => void;
  /** Open the medication instructions in the document reader. */
  onListen: () => void;
}) {
  const { t } = useI18n();
  const meds = [
    { name: "Furosemide", dose: t("meds.furosemideDose"), time: "8:00", done: taken },
    { name: "Ramipril", dose: t("meds.ramiprilDose"), time: "9:00", done: true },
    { name: "Bisoprolol", dose: t("meds.bisoprololDose"), time: "9:00", done: true },
  ];
  return (
    <section className={`${panel} p-6 md:p-8`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-2xl font-semibold">{t("meds.title")}</h2>
        <button onClick={onListen} className={`${button} border border-teal-200 text-teal-900`}>
          <Icon name="volume" />
          {t("meds.listen")}
        </button>
      </div>
      <p className="text-base text-slate-600 mt-3 mb-6">{t("meds.disclaimer")}</p>
      {meds.map((med, i) => (
        <div
          key={med.name}
          className="border-t border-slate-100 py-6 flex flex-wrap justify-between items-center gap-4"
        >
          <div className="min-w-0">
            <h3 className="text-lg font-semibold">{med.name}</h3>
            <p className="text-base text-slate-600 mt-1">{med.dose}</p>
            <p className="text-sm text-slate-600 mt-1">
              {med.time} · {med.done ? t("meds.taken") : t("meds.notTaken")}
            </p>
          </div>
          {i === 0 ? (
            <button
              aria-pressed={taken}
              onClick={onMedication}
              className={`${button} ${taken ? "border border-teal-700 text-teal-800" : "bg-teal-800 text-white"}`}
            >
              <Icon name={taken ? "check" : "plus"} />
              {taken ? t("meds.undo") : t("meds.markTaken")}
            </button>
          ) : (
            <span className="text-sm text-teal-800 flex gap-2">
              <Icon name="check" />
              {t("meds.sampleLog")}
            </span>
          )}
        </div>
      ))}
      <p className="text-base p-4 bg-amber-50 text-amber-950 rounded-lg mt-4">{t("meds.missed")}</p>
    </section>
  );
}
