// Request-an-appointment flow: choose a slot → review on the confirmation card → explicit Confirm.
// Writes go through the AppointmentService; the confirmation card itself never books anything.
import { useEffect, useMemo, useState } from "react";
import { AppointmentConfirmation } from "../../components/appointments/AppointmentConfirmation";
import { Icon } from "../../components/Icon";
import { Modal, button } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";
import {
  BookingRequestError,
  DEMO_CLINIC,
  formatAppointment,
  localTimeZone,
  type Appointment,
  type AppointmentService,
  type Slot,
} from "../../lib/appointmentService";
import type { DirectoryDoctor } from "../../lib/doctorDirectory";
import { confirmationLabels, statusLabel, statusMessage } from "./labels";

export function BookingDialog({
  doctor,
  service,
  onClose,
  onBooked,
  onViewAppointments,
}: {
  doctor: DirectoryDoctor;
  service: AppointmentService;
  onClose: () => void;
  /** Called once the service has saved the request (status "requested"). */
  onBooked: (appointment: Appointment) => void;
  onViewAppointments: () => void;
}) {
  const { t, locale } = useI18n();
  const [slots, setSlots] = useState<Slot[]>([]);
  const [day, setDay] = useState(0);
  const [startsAt, setStartsAt] = useState("");
  const [draft, setDraft] = useState<Appointment | null>(null);
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    service
      .availability(doctor.id, new Date(), 5)
      .then(setSlots, () => setSlots([]))
      .finally(() => setLoaded(true));
  }, [doctor.id, service]);
  // Connected clinic slots carry their own time zone; the local demo uses the browser's.
  const zoneOf = (slot?: Slot) => slot?.timeZone ?? localTimeZone();

  const days = useMemo(() => {
    const groups = new Map<string, Slot[]>();
    for (const slot of slots) {
      const key = new Date(slot.startsAt).toDateString();
      groups.set(key, [...(groups.get(key) ?? []), slot]);
    }
    return [...groups.values()];
  }, [slots]);

  const review = () => {
    const slot = slots.find((s) => s.startsAt === startsAt);
    setError("");
    setDraft({
      id: `${doctor.id}-${startsAt}`,
      doctorId: doctor.id,
      clinician: doctor.name,
      clinic: DEMO_CLINIC,
      startsAt,
      timeZone: zoneOf(slot),
      status: "draft",
      slotId: slot?.id,
    });
  };

  const confirm = async () => {
    if (!draft) return;
    setBusy(true);
    setError("");
    try {
      const result = await service.request(draft);
      setDraft(result);
      if (result.status === "unavailable") setTaken((list) => [...list, result.startsAt]);
      if (result.status === "requested") onBooked(result);
    } catch (e) {
      setError(
        t(
          e instanceof BookingRequestError && e.code === "already_requested"
            ? "book.alreadyRequested"
            : "book.error",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  const when = draft && formatAppointment(draft, locale);

  return (
    <Modal title={t("book.title")} close={onClose} closeLabel={t("common.close")}>
      {draft && when ? (
        <div className="space-y-4">
          <AppointmentConfirmation
            headingLevel={3}
            clinician={draft.clinician}
            clinic={draft.clinic}
            location={draft.location}
            date={when.date}
            time={when.time}
            timeZone={when.timeZone}
            status={draft.status}
            statusLabel={statusLabel(t, draft.status)}
            statusMessage={statusMessage(t, draft.status)}
            labels={confirmationLabels(t)}
            busy={busy}
            onConfirm={confirm}
            onChange={
              draft.status === "requested"
                ? undefined
                : () => {
                    setDraft(null);
                    setStartsAt("");
                  }
            }
          />
          {error && (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          )}
          {draft.status === "requested" && (
            <button
              onClick={onViewAppointments}
              className={`${button} bg-teal-700 text-white w-full`}
            >
              {t("appt.tabMine")}
              <Icon name="arrow" />
            </button>
          )}
          <p className="text-xs text-slate-600">
            {t(service.connected ? "appt.liveNotice" : "appt.demoNotice")}
          </p>
        </div>
      ) : (
        <>
          <div className="flex gap-4 items-center">
            <img
              src={doctor.image}
              alt={t("doctors.portrait", { name: doctor.name })}
              className="w-20 h-20 rounded-2xl object-cover bg-[#d5eeea]"
            />
            <div className="min-w-0">
              <h3 className="text-xl font-semibold break-words">{doctor.name}</h3>
              <p className="text-sm text-slate-600 mt-1">
                {t(doctor.specialtyKey)} · {DEMO_CLINIC}
              </p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mt-5">
            {t(service.connected ? "book.connected" : "book.illustrative")}
          </p>
          {loaded && !slots.length && (
            <p role="status" className="text-sm font-medium mt-4">
              {t("book.noSlots")}
            </p>
          )}
          <h3 className="text-sm font-semibold mt-5 mb-3">{t("book.day")}</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {days.map((group, i) => (
              <button
                key={group[0].startsAt}
                aria-pressed={day === i}
                onClick={() => {
                  setDay(i);
                  setStartsAt("");
                }}
                className={`${button} border ${day === i ? "bg-teal-700 text-white border-teal-700" : "border-slate-200"}`}
              >
                {
                  formatAppointment(
                    { startsAt: group[0].startsAt, timeZone: zoneOf(group[0]) },
                    locale,
                  ).shortDate
                }
              </button>
            ))}
          </div>
          <h3 className="text-sm font-semibold mt-5 mb-3">{t("book.times")}</h3>
          <div className="grid grid-cols-3 gap-2">
            {(days[day] ?? []).map((slot) => {
              const unavailable = !slot.available || taken.includes(slot.startsAt);
              return (
                <button
                  key={slot.startsAt}
                  aria-pressed={startsAt === slot.startsAt}
                  disabled={unavailable}
                  onClick={() => setStartsAt(slot.startsAt)}
                  className={`${button} border disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 disabled:line-through ${startsAt === slot.startsAt ? "bg-teal-50 border-teal-700 text-teal-900" : "border-slate-200"}`}
                >
                  {
                    formatAppointment({ startsAt: slot.startsAt, timeZone: zoneOf(slot) }, locale)
                      .time
                  }
                </button>
              );
            })}
          </div>
          <button
            disabled={!startsAt}
            onClick={review}
            className={`${button} bg-teal-700 text-white w-full mt-6 disabled:bg-slate-200 disabled:text-slate-600`}
          >
            {t("book.review")}
            <Icon name="arrow" />
          </button>
        </>
      )}
    </Modal>
  );
}
