import { Icon } from "./Icon";
import { button } from "./ui";
import type { Role } from "../types";

export function RoleSwitch({
  role,
  onChange,
  labels = {
    group: "Demo experience",
    Doctor: "Doctor view",
    Patient: "Patient view",
    demo: "Fictional demo",
  },
}: {
  role: Role;
  onChange: (role: Role) => void;
  /** Optional translations (the patient app passes its interface language). */
  labels?: { group: string; Doctor: string; Patient: string; demo?: string };
}) {
  return (
    <div
      role="group"
      aria-label={labels.group}
      className="inline-flex flex-wrap items-center rounded-xl border border-[#dce5df] bg-[#f4f7f5] p-1"
    >
      {labels.demo && (
        <span className="px-2 text-[11px] font-semibold uppercase tracking-wide text-amber-800">
          {labels.demo}
        </span>
      )}
      {(["Doctor", "Patient"] as const).map((item) => (
        <button
          key={item}
          aria-pressed={role === item}
          onClick={() => onChange(item)}
          className={`${button} ${role === item ? "bg-white text-teal-900 shadow-sm" : "text-slate-600"}`}
        >
          <Icon name={item === "Doctor" ? "people" : "grid"} />
          <span className="whitespace-nowrap">{labels[item]}</span>
        </button>
      ))}
    </div>
  );
}
