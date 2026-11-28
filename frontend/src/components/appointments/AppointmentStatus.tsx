// Appointment status badge. Colour is never the only signal: every status has an icon and a label.
import type { AppointmentStatus as Status } from "../../lib/appointmentService";
import { Icon, type IconName } from "../Icon";

const STYLES: Record<Status, { className: string; icon: IconName }> = {
  draft: { className: "bg-slate-100 text-slate-800 border-slate-300", icon: "document" },
  requested: { className: "bg-amber-50 text-amber-900 border-amber-300", icon: "clock" },
  confirmed: { className: "bg-teal-50 text-teal-900 border-teal-300", icon: "check" },
  declined: { className: "bg-red-50 text-red-800 border-red-300", icon: "close" },
  cancelled: { className: "bg-slate-100 text-slate-700 border-slate-300", icon: "close" },
  unavailable: { className: "bg-orange-50 text-orange-900 border-orange-300", icon: "alert" },
};

export function AppointmentStatus({ status, label }: { status: Status; label: string }) {
  const style = STYLES[status];
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.className}`}
    >
      <Icon name={style.icon} className="!w-3.5 !h-3.5" />
      <span className="break-words">{label}</span>
    </span>
  );
}
