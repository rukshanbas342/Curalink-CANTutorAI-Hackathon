// Appointment confirmation card: every detail in one place, a status shown as text + colour + icon,
// and Confirm / Change / Cancel. Cancelling asks again before calling onCancel.
// All text arrives translated through `labels` and `statusLabel`/`statusMessage`.
// Booking writes happen in the caller (see lib/appointmentService.ts), never here.
import { useId, useState } from "react";
import type { AppointmentStatus as Status } from "../../lib/appointmentService";
import { Icon, type IconName } from "../Icon";
import { button, panel } from "../ui";
import { AppointmentStatus } from "./AppointmentStatus";

export type AppointmentConfirmationLabels = {
  title: string;
  prompt: string;
  clinician: string;
  clinic: string;
  location: string;
  locationPending: string;
  date: string;
  time: string;
  timeZone: string;
  status: string;
  confirm: string;
  change: string;
  cancel: string;
  cancelQuestion: string;
  cancelYes: string;
  cancelNo: string;
  sending: string;
};

export function AppointmentConfirmation({
  clinician,
  clinic,
  location,
  date,
  time,
  timeZone,
  status,
  statusLabel,
  statusMessage,
  labels,
  busy = false,
  onConfirm,
  onChange,
  onCancel,
  headingLevel = 2,
}: {
  clinician: string;
  clinic: string;
  /** Omit when unknown: the card says the clinic will share it instead of inventing one. */
  location?: string;
  /** Pre-formatted in the patient's language, e.g. "Monday, December 1, 2026". */
  date: string;
  time: string;
  timeZone: string;
  status: Status;
  statusLabel: string;
  statusMessage: string;
  labels: AppointmentConfirmationLabels;
  /** While a request is being sent. */
  busy?: boolean;
  /** Shown for drafts only: the patient's explicit confirmation. */
  onConfirm?: () => void;
  onChange?: () => void;
  onCancel?: () => void;
  headingLevel?: 2 | 3;
}) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const titleId = useId();
  const questionId = useId();
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const canConfirm = status === "draft" && onConfirm;
  const canCancel = (status === "requested" || status === "confirmed") && onCancel;
  const canChange = status !== "cancelled" && onChange;
  const rows: { icon: IconName; label: string; value: string; muted?: boolean }[] = [
    { icon: "people", label: labels.clinician, value: clinician },
    { icon: "shield", label: labels.clinic, value: clinic },
    {
      icon: "pin",
      label: labels.location,
      value: location || labels.locationPending,
      muted: !location,
    },
    { icon: "calendar", label: labels.date, value: date },
    { icon: "clock", label: labels.time, value: time },
    { icon: "globe", label: labels.timeZone, value: timeZone },
  ];
  const messageTone =
    status === "unavailable" || status === "declined"
      ? "bg-orange-50 text-orange-950 border-orange-200"
      : status === "confirmed"
        ? "bg-teal-50 text-teal-950 border-teal-200"
        : "bg-slate-50 text-slate-800 border-slate-200";

  return (
    <section className={`${panel} p-5 md:p-6`} aria-labelledby={titleId}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Heading id={titleId} className="text-xl font-semibold">
          {labels.title}
        </Heading>
        <div className="flex items-center gap-2 text-sm">
          <span className="sr-only">{labels.status}:</span>
          <AppointmentStatus status={status} label={statusLabel} />
        </div>
      </div>
      {status === "draft" && <p className="mt-2 text-sm text-slate-600">{labels.prompt}</p>}

      <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="flex gap-3 min-w-0">
            <Icon name={row.icon} className="mt-0.5 text-teal-800" />
            <div className="min-w-0">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {row.label}
              </dt>
              <dd
                className={`mt-0.5 break-words ${row.muted ? "text-sm text-slate-600 italic" : "text-base font-medium text-slate-900"}`}
              >
                {row.value}
              </dd>
            </div>
          </div>
        ))}
      </dl>

      <p
        role="status"
        aria-live="polite"
        className={`mt-5 rounded-lg border p-3 text-sm leading-6 ${messageTone}`}
      >
        {busy ? labels.sending : statusMessage}
      </p>

      {confirmingCancel ? (
        <div
          className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4"
          role="alertdialog"
          aria-labelledby={questionId}
        >
          <p id={questionId} className="font-medium text-red-950">
            {labels.cancelQuestion}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => {
                setConfirmingCancel(false);
                onCancel?.();
              }}
              className={`${button} bg-red-700 text-white`}
            >
              {labels.cancelYes}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingCancel(false)}
              className={`${button} border border-slate-300 bg-white`}
            >
              {labels.cancelNo}
            </button>
          </div>
        </div>
      ) : (
        (canConfirm || canChange || canCancel) && (
          <div className="mt-5 flex flex-wrap gap-2">
            {canConfirm && (
              <button
                type="button"
                onClick={onConfirm}
                disabled={busy}
                className={`${button} bg-teal-800 text-white disabled:bg-slate-200 disabled:text-slate-600`}
              >
                <Icon name="check" />
                {labels.confirm}
              </button>
            )}
            {canChange && (
              <button
                type="button"
                onClick={onChange}
                disabled={busy}
                className={`${button} border ${status === "unavailable" || status === "declined" ? "border-teal-700 bg-teal-700 text-white" : "border-slate-300 bg-white"}`}
              >
                <Icon name="calendar" />
                {labels.change}
              </button>
            )}
            {canCancel && (
              <button
                type="button"
                onClick={() => setConfirmingCancel(true)}
                disabled={busy}
                className={`${button} border border-red-200 bg-white text-red-700`}
              >
                <Icon name="close" />
                {labels.cancel}
              </button>
            )}
          </div>
        )
      )}
    </section>
  );
}
