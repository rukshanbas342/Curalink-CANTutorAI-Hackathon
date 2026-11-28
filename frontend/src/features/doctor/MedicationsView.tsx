import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";

export function MedicationsView({
  taken,
  recordMedication,
  setNotice,
  go,
}: {
  taken: boolean;
  recordMedication: () => void;
  setNotice: (n: string) => void;
  go: (view: string) => void;
}) {
  return (
    <section className={`${panel} p-6`}>
      <h2 className="text-lg font-semibold">Medication support</h2>
      <p className="text-sm text-slate-600 mt-2 mb-6">
        Margaret Wilson · Fictional discharge plan · Reconcile against the signed EMR prescription.
      </p>
      {[
        {
          name: "Furosemide",
          dose: "20 mg · Once daily, in the morning",
          time: "8:00 AM",
          status: taken ? "Taken (demo)" : "Missed dose",
        },
        { name: "Ramipril", dose: "5 mg · Once daily", time: "9:00 AM", status: "Taken" },
        { name: "Bisoprolol", dose: "2.5 mg · Once daily", time: "9:00 AM", status: "Taken" },
      ].map((med, i) => (
        <div
          key={med.name}
          className="flex flex-wrap gap-4 justify-between items-center border-t border-slate-100 py-5"
        >
          <div className="flex gap-4 items-center">
            <span className="p-3 rounded-xl bg-teal-50 text-teal-800">
              <Icon name="pill" />
            </span>
            <div>
              <h3 className="font-semibold">{med.name}</h3>
              <p className="text-sm text-slate-600 mt-1">{med.dose}</p>
            </div>
          </div>
          <span className="text-sm text-slate-600">{med.time}</span>
          <span
            className={`text-sm ${med.status === "Missed dose" ? "text-red-700" : "text-teal-800"}`}
          >
            {med.status}
          </span>
          <button
            className={`${button} border border-slate-200`}
            onClick={() =>
              i === 0
                ? (recordMedication(), setNotice("Demo medication log updated in both views."))
                : setNotice(`${med.name}: taken at 9:00 AM in the sample log.`)
            }
          >
            {i === 0 ? (taken ? "Undo demo log" : "Log as taken") : "View log"}
          </button>
        </div>
      ))}
      <div className="mt-6 p-4 bg-amber-50 text-amber-900 text-sm rounded-lg">
        Missed a dose? Ask the pharmacist or care team; this demo does not advise doubling or
        changing a dose.
      </div>
      <button
        onClick={() => go("Follow-up calls")}
        className={`${button} bg-teal-800 text-white mt-5`}
      >
        <Icon name="voice" />
        Preview voice reminder
      </button>
    </section>
  );
}
