// Top-level state shared by the doctor and patient views.
// Feature UI lives in src/features/doctor and src/features/patient.
import { useEffect, useState } from "react";
import { initialPatients } from "./data/patients";
import { DoctorWorkspace } from "./features/doctor/DoctorWorkspace";
import { PatientExperience } from "./features/patient/PatientExperience";
import { useAuth } from "./lib/authContext";
import type { Patient, Role } from "./types";

// Sign-in comes first (features/auth/AuthProvider). Signed in, the workspace comes from the
// account's stored role and can't be switched. Without Supabase keys the demo role switch works.
export default function App() {
  const auth = useAuth();
  const signedIn = auth.account;
  const [role, setRole] = useState<Role>(signedIn?.role === "doctor" ? "Doctor" : "Patient");
  useEffect(() => {
    if (signedIn) setRole(signedIn.role === "doctor" ? "Doctor" : "Patient");
  }, [signedIn?.id, signedIn?.role]);
  const account = signedIn
    ? { name: signedIn.fullName || signedIn.email, onSignOut: auth.signOut }
    : undefined;
  const [patients, setPatients] = useState<Patient[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("voiceos-patients") || "null") || initialPatients;
    } catch {
      return initialPatients;
    }
  });
  const [logs, setLogs] = useState<string[]>([]);
  const [resolved, setResolved] = useState(false);
  const [taken, setTaken] = useState(() => patients[0].adherence === 100);
  useEffect(() => {
    try {
      localStorage.setItem("voiceos-patients", JSON.stringify(patients));
    } catch {
      /* Storage can be unavailable in private browsing. */
    }
  }, [patients]);
  const recordMedication = () => {
    setTaken(!taken);
    setPatients((ps) => ps.map((p, i) => (i === 0 ? { ...p, adherence: taken ? 67 : 100 } : p)));
  };
  const switchRole = (next: Role) => {
    if (signedIn) return; // Signed-in accounts stay in their own workspace.
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setRole(next);
  };
  if (role === "Patient")
    return (
      <PatientExperience
        taken={taken}
        onMedication={recordMedication}
        reviewed={resolved}
        onRoleChange={switchRole}
        account={account}
        onCheckIn={(concern) => {
          const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
          setLogs((l) => [
            `${time} · Margaret Wilson · Patient check-in: ${concern ? "increased breathlessness — clinical review needed" : "breathing same or better"}`,
            ...l,
          ]);
          if (concern) {
            setResolved(false);
            setPatients((ps) => ps.map((p, i) => (i === 0 ? { ...p, risk: "High risk" } : p)));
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
      resolved={resolved}
      setResolved={setResolved}
      onRoleChange={switchRole}
      account={account}
    />
  );
}
