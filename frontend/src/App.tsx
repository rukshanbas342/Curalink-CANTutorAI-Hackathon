// Top-level state shared by the doctor and patient views.
// Feature UI lives in src/features/doctor and src/features/patient.
import { useEffect, useState } from "react";
import { initialPatients } from "./data/patients";
import { DoctorWorkspace } from "./features/doctor/DoctorWorkspace";
import { PatientExperience } from "./features/patient/PatientExperience";
import type { Patient, Role } from "./types";

/** The fictional patient shown in the signed-out patient demo. Matched by name, not list order. */
const DEMO_PATIENT = "Margaret Wilson";

export default function App() {
  const [role, setRole] = useState<Role>("Patient");
  const [patients, setPatients] = useState<Patient[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("voiceos-patients") || "null") || initialPatients;
    } catch {
      return initialPatients;
    }
  });
  const [logs, setLogs] = useState<string[]>([]);
  // Patients whose latest check-in a clinician acknowledged, by name (one entry per patient).
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [taken, setTaken] = useState(
    () => patients.find((p) => p.name === DEMO_PATIENT)?.adherence === 100,
  );
  useEffect(() => {
    try {
      localStorage.setItem("voiceos-patients", JSON.stringify(patients));
    } catch {
      /* Storage can be unavailable in private browsing. */
    }
  }, [patients]);
  const updatePatient = (name: string, change: Partial<Patient>) =>
    setPatients((ps) => ps.map((p) => (p.name === name ? { ...p, ...change } : p)));
  const recordMedication = () => {
    setTaken(!taken);
    updatePatient(DEMO_PATIENT, { adherence: taken ? 67 : 100 });
  };
  const switchRole = (next: Role) => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setRole(next);
  };
  if (role === "Patient")
    return (
      <PatientExperience
        taken={taken}
        onMedication={recordMedication}
        reviewed={reviewed.includes(DEMO_PATIENT)}
        onRoleChange={switchRole}
        onCheckIn={(concern) => {
          const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          setLogs((l) => [
            `${time} · ${DEMO_PATIENT} · Patient check-in: ${concern ? "increased breathlessness — clinical review needed" : "breathing same or better"}`,
            ...l,
          ]);
          if (concern) {
            // A new concern needs a new review, for this patient only.
            setReviewed((r) => r.filter((name) => name !== DEMO_PATIENT));
            updatePatient(DEMO_PATIENT, { risk: "High risk" });
          }
        }}
      />
    );
  return (
    <DoctorWorkspace
      patients={patients}
      setPatients={setPatients}
      logs={logs}
      setLogs={setLogs}
      taken={taken}
      recordMedication={recordMedication}
      reviewed={reviewed}
      onReview={(name) => setReviewed((r) => (r.includes(name) ? r : [...r, name]))}
      onRoleChange={switchRole}
    />
  );
}
