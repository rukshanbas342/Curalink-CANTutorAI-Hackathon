// Which appointment requests a clinician decided since the last refresh.
import type { Appointment, AppointmentStatus } from "./appointmentService";

export type StatusSnapshot = Map<string, AppointmentStatus>;

export const snapshot = (list: Appointment[]): StatusSnapshot =>
  new Map(list.map((a) => [a.id, a.status]));

/**
 * Requests that were waiting ("requested") last time and are now confirmed or declined.
 * With no previous snapshot (first load, new account) nothing counts as new.
 */
export function decidedSince(before: StatusSnapshot | null, list: Appointment[]): Appointment[] {
  if (!before) return [];
  return list.filter(
    (a) =>
      before.get(a.id) === "requested" && (a.status === "confirmed" || a.status === "declined"),
  );
}
