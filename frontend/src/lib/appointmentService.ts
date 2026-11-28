// Appointment booking integration boundary.
//
// Presentation components (AppointmentConfirmation, AppointmentStatus) never call this.
// Feature screens call it and pass the result down as props.
//
// demoAppointmentService keeps requests in localStorage and never marks anything "confirmed":
// only a connected clinic system may confirm. Replace it with a Supabase- or EHR-backed
// implementation of AppointmentService when the backend exists.

export type AppointmentStatus =
  | "draft"
  | "requested"
  | "confirmed"
  | "declined"
  | "cancelled"
  | "unavailable";

export type Appointment = {
  id: string;
  doctorId: string;
  clinician: string;
  clinic: string;
  /** Unknown until the clinic responds; the UI says so rather than inventing an address. */
  location?: string;
  /** ISO 8601 start time. */
  startsAt: string;
  /** IANA time zone the appointment is in, e.g. "America/Toronto". */
  timeZone: string;
  status: AppointmentStatus;
  /** Backend slot id, when the slot came from a connected clinic system. */
  slotId?: string;
};

export type Slot = {
  startsAt: string;
  available: boolean;
  /** Backend slot id (connected clinic only). */
  id?: string;
  /** IANA zone the clinic offers this slot in; the demo uses the browser's zone. */
  timeZone?: string;
};

/** A request the clinic system refused for a reason other than the slot being taken. */
export class BookingRequestError extends Error {
  constructor(
    readonly code: string,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "BookingRequestError";
  }
}

export interface AppointmentService {
  /** True when requests go to a real clinic system (Supabase) rather than this browser. */
  readonly connected?: boolean;
  list(): Promise<Appointment[]>;
  availability(doctorId: string, from: Date, days: number): Promise<Slot[]>;
  /** Send a request. Resolves with the saved appointment, status "requested" or "unavailable". */
  request(draft: Appointment): Promise<Appointment>;
  cancel(id: string): Promise<Appointment>;
}

const STORAGE_KEY = "curalink-appointments";
const SLOT_TIMES = ["09:00", "10:30", "13:00", "14:30", "15:00", "16:30"];

export const DEMO_CLINIC = "Maple Health";
export const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

function read(): Appointment[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}
function write(list: Appointment[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* Storage unavailable: the request still shows for this session. */
  }
}

/**
 * Demo scenario: the 4:30 PM slot on the first offered day looks free but is "taken" when
 * requested, so the team can show the slot-no-longer-available state.
 */
const isDemoRaceSlot = (startsAt: string, from = new Date()) => {
  const first = new Date(from);
  first.setDate(first.getDate() + 1);
  const d = new Date(startsAt);
  return d.toDateString() === first.toDateString() && d.getHours() === 16 && d.getMinutes() === 30;
};

export const demoAppointmentService: AppointmentService = {
  async list() {
    return read();
  },
  async availability(_doctorId, from, days) {
    const slots: Slot[] = [];
    for (let i = 1; i <= days; i++) {
      for (const time of SLOT_TIMES) {
        const d = new Date(from);
        d.setDate(d.getDate() + i);
        const [h, m] = time.split(":").map(Number);
        d.setHours(h, m, 0, 0);
        const taken = read().some(
          (a) => a.startsAt === d.toISOString() && a.status === "requested",
        );
        slots.push({ startsAt: d.toISOString(), available: !taken });
      }
    }
    return slots;
  },
  async request(draft) {
    await new Promise((r) => setTimeout(r, 600));
    if (isDemoRaceSlot(draft.startsAt)) return { ...draft, status: "unavailable" };
    const saved: Appointment = { ...draft, status: "requested" };
    write([saved, ...read().filter((a) => a.id !== draft.id)]);
    return saved;
  },
  async cancel(id) {
    const list = read();
    const found = list.find((a) => a.id === id);
    if (!found) throw new Error(`Unknown appointment: ${id}`);
    const cancelled: Appointment = { ...found, status: "cancelled" };
    write(list.map((a) => (a.id === id ? cancelled : a)));
    return cancelled;
  },
};

/** The next upcoming appointment that is still active. */
export const nextAppointment = (list: Appointment[]) =>
  list
    .filter((a) => a.status === "requested" || a.status === "confirmed")
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];

/** Format an appointment's date and time in the patient's language and the clinic's zone. */
export function formatAppointment(
  appointment: Pick<Appointment, "startsAt" | "timeZone">,
  locale: string,
) {
  const date = new Date(appointment.startsAt);
  const opts = { timeZone: appointment.timeZone };
  return {
    date: date.toLocaleDateString(locale, {
      ...opts,
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    shortDate: date.toLocaleDateString(locale, {
      ...opts,
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    time: date.toLocaleTimeString(locale, { ...opts, hour: "numeric", minute: "2-digit" }),
    timeZone:
      new Intl.DateTimeFormat(locale, { ...opts, timeZoneName: "long" })
        .formatToParts(date)
        .find((p) => p.type === "timeZoneName")?.value ?? appointment.timeZone,
  };
}
