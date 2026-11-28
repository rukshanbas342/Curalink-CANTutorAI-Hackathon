import { Icon } from "../../components/Icon";
import { Modal, button } from "../../components/ui";
import type { Patient } from "../../types";

export function NewDischargeModal({
  close,
  onCreate,
}: {
  close: () => void;
  onCreate: (patient: Patient) => void;
}) {
  return (
    <Modal title="Start a connected recovery" close={close}>
      <p className="text-sm text-slate-600 mb-5">
        Create a fictional discharge record. Saved only in this browser; do not enter real patient
        information.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const name = String(data.get("name")).trim();
          if (!name) return;
          onCreate({
            name,
            initials: name
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join(""),
            age: Number(data.get("age")),
            condition: String(data.get("condition")),
            day: 1,
            language: String(data.get("language")),
            risk: "On track",
            adherence: 100,
            color: "bg-teal-100 text-teal-800",
          });
        }}
        className="space-y-4"
      >
        {[
          { label: "Fictional patient name", name: "name", type: "text" },
          { label: "Age", name: "age", type: "number" },
          { label: "Discharge diagnosis", name: "condition", type: "text" },
        ].map((f) => (
          <label key={f.name} className="block text-sm">
            {f.label}
            <input
              name={f.name}
              type={f.type}
              min={f.type === "number" ? 18 : undefined}
              max={f.type === "number" ? 120 : undefined}
              required
              className="mt-2 block w-full border border-slate-300 rounded-lg px-3 min-h-11"
            />
          </label>
        ))}
        <label className="block text-sm">
          Preferred language
          <select
            name="language"
            className="mt-2 block w-full border border-slate-300 rounded-lg px-3 min-h-11"
          >
            {["English", "French", "Hindi", "Mandarin", "Arabic"].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="flex gap-3 items-start text-sm py-2">
          <input type="checkbox" required className="mt-1" />I confirm this is fictional data and
          simulate consent to automated recovery check-ins.
        </label>
        <button className={`${button} bg-teal-800 text-white w-full`} type="submit">
          Create demo discharge plan
          <Icon name="arrow" />
        </button>
      </form>
    </Modal>
  );
}
