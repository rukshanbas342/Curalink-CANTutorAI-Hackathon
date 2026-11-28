import { AppointmentStatus } from "../../components/appointments/AppointmentStatus";
import { Icon, type IconName } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";
import { formatAppointment, type Appointment } from "../../lib/appointmentService";
import { statusLabel } from "./labels";
import type { PatientView } from "./navigation";

export function HomePage({
  taken,
  submitted,
  reviewed,
  next,
  onNavigate,
  onStartCheckin,
  onOpenVoice,
  onFindDoctor,
}: {
  taken: boolean;
  submitted: boolean;
  reviewed: boolean;
  /** The next active appointment request, if any. */
  next?: Appointment;
  onNavigate: (view: PatientView) => void;
  onStartCheckin: () => void;
  onOpenVoice: () => void;
  onFindDoctor: () => void;
}) {
  const { t, locale } = useI18n();
  const tasks: { done: boolean; title: string; detail: string; icon: IconName; run: () => void }[] =
    [
      {
        done: taken,
        title: t("home.taskMed"),
        detail: taken ? t("home.taskMedDone") : t("home.taskMedPending"),
        icon: "pill",
        run: () => onNavigate("medications"),
      },
      {
        done: submitted,
        title: t("home.taskCheckin"),
        detail: submitted ? t("home.taskCheckinDone") : t("home.taskCheckinPending"),
        icon: "voice",
        run: onStartCheckin,
      },
      {
        done: false,
        title: t("home.taskPlan"),
        detail: t("home.taskPlanDetail"),
        icon: "clock",
        run: () => onNavigate("carePlan"),
      },
    ];
  const when = next && formatAppointment(next, locale);

  return (
    <>
      <section className="mb-4 rounded-2xl bg-teal-900 text-white p-5 md:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/10">
          <Icon name="voice" className="!w-7 !h-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">{t("home.voiceTitle")}</h2>
          <p className="text-sm leading-6 text-teal-50 mt-1">{t("home.voiceText")}</p>
        </div>
        <button onClick={onOpenVoice} className={`${button} bg-white text-teal-900 shrink-0`}>
          <Icon name="voice" />
          {t("home.voiceCta")}
        </button>
      </section>

      <section className="grid lg:grid-cols-[1.4fr_1fr] gap-4 mb-4">
        <section className={`${panel} p-5`}>
          <div className="flex justify-between items-center gap-3 flex-wrap">
            <h2 className="text-lg font-semibold">{t("home.nextSteps")}</h2>
            <span className="text-sm text-teal-800">
              {t("home.tasksDone", { done: Number(taken) + Number(submitted) })}
            </span>
          </div>
          <ul className="divide-y divide-slate-100 mt-3">
            {tasks.map((item) => (
              <li key={item.title}>
                <button
                  onClick={item.run}
                  className="flex items-center gap-3 py-4 text-left w-full min-h-11 rounded-lg"
                >
                  <span
                    className={`h-7 w-7 shrink-0 rounded-full border flex items-center justify-center ${item.done ? "bg-teal-800 text-white border-teal-800" : "border-slate-300 text-slate-600"}`}
                  >
                    <Icon name={item.done ? "check" : item.icon} className="!w-4 !h-4" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-base font-medium">{item.title}</span>
                    <span className="block text-sm text-slate-600 mt-1">{item.detail}</span>
                  </span>
                  <Icon name="arrow" className="text-slate-600 !w-4 !h-4 rtl:rotate-180" />
                </button>
              </li>
            ))}
          </ul>
        </section>
        <div className="rounded-xl bg-[#eef7f2] border border-[#d2e4d8] p-5 flex flex-col items-start">
          <span className="text-sm font-semibold text-teal-800 flex items-center gap-2 uppercase">
            <Icon name="chart" />
            {t("home.dailyCheck")}
          </span>
          <h2 className="text-2xl font-semibold leading-tight mt-4">{t("home.feeling")}</h2>
          <p className="text-sm leading-6 text-slate-600 mt-2">{t("home.feelingText")}</p>
          <button
            onClick={onStartCheckin}
            className={`${button} bg-teal-700 text-white mt-5 w-full`}
          >
            {submitted ? t("home.checkinAgain") : t("home.checkinStart")}
            <Icon name="arrow" />
          </button>
          <p className="text-sm text-slate-600 mt-3 flex items-center gap-2">
            <Icon name="volume" className="!w-4 !h-4" />
            {t("home.checkinMeta")}
          </p>
        </div>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <button
          onClick={() => (next ? onNavigate("appointments") : onFindDoctor())}
          className={`${panel} p-4 text-left hover:border-teal-600`}
        >
          <div className="flex items-center gap-2">
            <Icon name="calendar" className="text-teal-800" />
            <h2 className="font-semibold text-base">{t("home.followUp")}</h2>
            <Icon name="arrow" className="ml-auto !w-4 !h-4" />
          </div>
          {next && when ? (
            <div className="mt-2 space-y-2">
              <p className="text-sm leading-6 text-slate-700">
                {next.clinician} · {when.shortDate} · {when.time}
              </p>
              <AppointmentStatus status={next.status} label={statusLabel(t, next.status)} />
            </div>
          ) : (
            <p className="text-sm leading-6 text-slate-600 mt-2">{t("home.followUpNone")}</p>
          )}
        </button>
        <button
          onClick={() => onNavigate("documents")}
          className={`${panel} p-4 text-left hover:border-teal-600`}
        >
          <div className="flex items-center gap-2">
            <Icon name="document" className="text-teal-800" />
            <h2 className="font-semibold text-base">{t("home.documents")}</h2>
            <Icon name="arrow" className="ml-auto !w-4 !h-4" />
          </div>
          <p className="text-sm leading-6 text-slate-600 mt-2">{t("home.documentsText")}</p>
        </button>
        <button
          onClick={() => onNavigate("carePlan")}
          className={`${panel} p-4 text-left hover:border-teal-600`}
        >
          <div className="flex items-center gap-2">
            <Icon name="people" className="text-teal-800" />
            <h2 className="font-semibold text-base">{t("home.careTeam")}</h2>
            <Icon name="arrow" className="ml-auto !w-4 !h-4" />
          </div>
          <p className="text-sm leading-6 text-slate-600 mt-2">
            {reviewed ? t("home.careTeamReviewed") : t("home.careTeamPending")}
          </p>
        </button>
      </section>
    </>
  );
}
