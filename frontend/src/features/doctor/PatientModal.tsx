import { Badge, Modal, button } from "../../components/ui";
import type { Patient } from "../../types";

export function PatientModal({
  patient,
  close,
  onPreviewCheckIn,
  onAcknowledge,
}: {
  patient: Patient;
  close: () => void;
  onPreviewCheckIn: () => void;
  onAcknowledge: () => void;
}) {
  return (
    <Modal title={patient.name} close={close}>
      <div className="flex gap-3 items-center">
        <Badge risk={patient.risk} />
        <span className="text-sm text-slate-600">
          {patient.age} years · {patient.language}
        </span>
      </div>
      <h3 className="font-semibold mt-6">{patient.condition}</h3>
      <p className="text-sm text-slate-600 mt-2">
        Day {patient.day} after discharge · {patient.adherence}% recorded medication adherence.
      </p>
      <h3 className="font-semibold mt-6 mb-3">Recovery journey</h3>
      {[
        "Discharge plan explained & consent recorded",
        "Medication instructions confirmed with teach-back",
        "Daily voice check-in and symptom screening",
        "Care-team review & clinic follow-up",
      ].map((s, i) => (
        <div key={s} className="flex items-center gap-3 py-3 text-sm border-b border-slate-100">
          <span className="w-7 h-7 rounded-full bg-teal-50 flex items-center justify-center text-xs text-teal-800">
            {i + 1}
          </span>
          {s}
        </div>
      ))}
      <p className="text-xs text-slate-600 mt-4">
        Sample plan: follow signed discharge instructions; contact your care team for new symptoms.
        Call 911 for severe symptoms.
      </p>
      <div className="flex flex-wrap gap-3 mt-6">
        <button className={`${button} bg-teal-800 text-white`} onClick={onPreviewCheckIn}>
          Preview check-in
        </button>
        <button className={`${button} border border-slate-200`} onClick={onAcknowledge}>
          Acknowledge clinical review
        </button>
      </div>
    </Modal>
  );
}
