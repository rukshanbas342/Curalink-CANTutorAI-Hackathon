// Patient app navigation state, shared by the shell, the pages and Voice OS commands.

export type PatientView =
  | "home"
  | "appointments"
  | "medications"
  | "carePlan"
  | "documents"
  | "checkin"
  | "settings";

export type AppointmentTab = "mine" | "find" | "saved";

/** Ask the documents page to open a document (from a button or a voice command). */
export type DocumentRequest = {
  id: string;
  language: string;
  /** Section id to jump to, e.g. "recommendations". */
  section?: string;
  /** Start reading aloud once loaded (only after an explicit patient action). */
  autoplay?: boolean;
  /** Read only the requested section (answering a question), not the rest of the document. */
  onlySection?: boolean;
  /** Changes on every request so the same document can be re-requested. */
  nonce: number;
};

export const NAV_ITEMS = [
  { view: "home", label: "nav.home" },
  { view: "appointments", label: "nav.appointments" },
  { view: "medications", label: "nav.medications" },
  { view: "carePlan", label: "nav.carePlan" },
  { view: "documents", label: "nav.documents" },
] as const;
