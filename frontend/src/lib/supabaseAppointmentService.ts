// Appointment booking through Supabase, following docs/backend-contract.md.
//
// Used when a demo patient is signed in. The server checks who is calling, so this only ever
// sees the signed-in patient's own requests (including ones made from VoiceOS).
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BookingRequestError,
  demoAppointmentService,
  type Appointment,
  type AppointmentService,
  type AppointmentStatus,
  type Slot,
} from "./appointmentService";
import { directory } from "./doctorDirectory";

/** AppointmentRequest from the backend contract. */
export type AppointmentRequestRow = {
  id: string;
  status: "pending" | "confirmed" | "declined" | "cancelled";
  patientId: string;
  patientName: string;
  clinicianId: string;
  clinicianName: string;
  documentId: string;
  sectionId: string;
  slotId: string;
  slotStart: string;
  durationMinutes: number;
  timeZone: string;
  language: string;
  requestedAt: string;
  decidedAt: string | null;
  declineReason: string | null;
  cancelledAt: string | null;
};

type SlotRow = {
  id: string;
  clinicianId: string;
  start: string;
  durationMinutes: number;
  timeZone: string;
};

type CareTeamMember = { clinicianId: string; name: string; clinic: string; sectionId: string };

const STATUS: Record<AppointmentRequestRow["status"], AppointmentStatus> = {
  pending: "requested",
  confirmed: "confirmed",
  declined: "declined",
  cancelled: "cancelled",
};

/** "Dr. Sarah Chen" and "Sarah Chen" match. */
const personKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/^(dr|dre|doctor)\.?\s+/, "")
    .replace(/\s+/g, " ")
    .trim();

const directoryIdFor = (name: string) =>
  directory.find((d) => personKey(d.name) === personKey(name))?.id;

/** Supabase returns { message: code, details: readable } for booking errors. */
function toError(error: { message: string; details?: string | null }) {
  return new BookingRequestError(error.message, error.details ?? error.message);
}

/** A network failure (no answer from the server) is safe to retry with the same key. */
const isNetworkError = (error: { message: string; code?: string }) =>
  !error.code && /fetch|network|timed? ?out/i.test(error.message);

export async function rpc<T>(
  client: SupabaseClient,
  fn: string,
  args: Record<string, unknown> = {},
): Promise<T> {
  const { data, error } = await client.rpc(fn, args);
  if (error) throw toError(error);
  return data as T;
}

/** Backend languages are "en", "fr" and "ta". */
const BACKEND_LANGUAGES = ["en", "fr", "ta"];

export function createSupabaseAppointmentService(
  client: SupabaseClient,
  options: {
    /** Language for the request: the interface language if supported, else the saved preference. */
    language: () => string;
  },
): AppointmentService {
  let team: Promise<CareTeamMember[]> | null = null;
  const slotIds = new Map<string, string>(); // `${clinicianId}|${start}` -> slot id

  // Clinicians the patient can book with: those named on their follow-up sections.
  const careTeam = () =>
    (team ??= (async () => {
      const sections = await client
        .from("document_sections")
        .select("id, care_assignment_id")
        .eq("kind", "follow-up")
        .not("care_assignment_id", "is", null);
      if (sections.error) throw toError(sections.error);
      const assignmentIds = sections.data.map((s) => s.care_assignment_id as string);
      if (!assignmentIds.length) return [];
      const assignments = await client
        .from("care_assignments")
        .select("id, clinician_id")
        .eq("active", true)
        .in("id", assignmentIds);
      if (assignments.error) throw toError(assignments.error);
      const clinicianIds = [...new Set(assignments.data.map((a) => a.clinician_id as string))];
      const details = await client
        .from("provider_details")
        .select("profile_id, display_name, clinic_name")
        .in("profile_id", clinicianIds);
      if (details.error) throw toError(details.error);
      return sections.data.flatMap((s) => {
        const a = assignments.data.find((x) => x.id === s.care_assignment_id);
        const d = a && details.data.find((x) => x.profile_id === a.clinician_id);
        return a && d
          ? [
              {
                clinicianId: a.clinician_id as string,
                name: d.display_name as string,
                clinic: d.clinic_name as string,
                sectionId: s.id as string,
              },
            ]
          : [];
      });
    })().catch((e) => {
      team = null; // retry next time
      throw e;
    }));

  /** Directory doctor id (or clinician id) -> care team member, if the patient can book them. */
  const member = async (doctorId: string) => {
    const doctor = directory.find((d) => d.id === doctorId);
    return (await careTeam()).find(
      (m) => m.clinicianId === doctorId || (doctor && personKey(doctor.name) === personKey(m.name)),
    );
  };

  const toAppointment = async (row: AppointmentRequestRow): Promise<Appointment> => {
    const clinic = (await careTeam().catch(() => [])).find(
      (m) => m.clinicianId === row.clinicianId,
    )?.clinic;
    return {
      id: row.id,
      doctorId: directoryIdFor(row.clinicianName) ?? row.clinicianId,
      clinician: row.clinicianName,
      clinic: clinic ?? "",
      startsAt: row.slotStart,
      timeZone: row.timeZone,
      status: STATUS[row.status],
      slotId: row.slotId,
    };
  };

  return {
    connected: true,

    async list() {
      const rows = await rpc<AppointmentRequestRow[]>(client, "list_my_appointments");
      const connected = await Promise.all(rows.map(toAppointment));
      // Requests to directory doctors who aren't in the clinic system yet (demo times, this browser).
      const local: Appointment[] = [];
      for (const a of await demoAppointmentService.list())
        if (!(await member(a.doctorId))) local.push(a);
      return [...connected, ...local];
    },

    async availability(doctorId, from, days) {
      const m = await member(doctorId);
      // Not in the clinic system yet (e.g. Dr. Wilson): offer demo times, kept in this browser.
      if (!m) return demoAppointmentService.availability(doctorId, from, days);
      const to = new Date(from);
      to.setDate(to.getDate() + Math.max(days, 14));
      const rows = await rpc<SlotRow[]>(client, "list_available_slots", {
        p_clinician_id: m.clinicianId,
        p_from: from.toISOString(),
        p_to: to.toISOString(),
      });
      return rows.map((s): Slot => {
        slotIds.set(`${m.clinicianId}|${s.start}`, s.id);
        return { startsAt: s.start, available: true, id: s.id, timeZone: s.timeZone };
      });
    },

    async request(draft) {
      const m = await member(draft.doctorId);
      if (!m) return demoAppointmentService.request(draft); // demo doctor: saved in this browser
      const slotId = draft.slotId ?? (m && slotIds.get(`${m.clinicianId}|${draft.startsAt}`));
      if (!m || !slotId) throw new BookingRequestError("invalid_input", "Choose a time first.");
      // One key per attempt; a lost connection is retried once with the same key, so the
      // server returns the original request instead of creating a duplicate.
      const args = {
        p_section_id: m.sectionId,
        p_slot_id: slotId,
        p_language: BACKEND_LANGUAGES.includes(options.language()) ? options.language() : "en",
        p_idempotency_key: crypto.randomUUID(),
      };
      let result = await client.rpc("request_appointment", args);
      if (result.error && isNetworkError(result.error))
        result = await client.rpc("request_appointment", args);
      if (result.error) {
        if (result.error.message === "slot_unavailable") return { ...draft, status: "unavailable" };
        throw toError(result.error);
      }
      return toAppointment(result.data as AppointmentRequestRow);
    },

    async cancel(id) {
      if ((await demoAppointmentService.list()).some((a) => a.id === id))
        return demoAppointmentService.cancel(id);
      return toAppointment(
        await rpc<AppointmentRequestRow>(client, "cancel_appointment", { p_request_id: id }),
      );
    },
  };
}
