import { Icon } from "./Icon";
import { button } from "./ui";
import type { Role } from "../types";

export function RoleSwitch({
  role,
  onChange,
  labels = { group: "Demo experience", Doctor: "Doctor view", Patient: "Patient view" },
}: {
  role: Role;
  onChange: (role: Role) => void;
  /** Optional translations (the patient app passes its interface language). */
  labels?: { group: string; Doctor: string; Patient: string };
}) {
  return (
    <div
      role="group"
      aria-label={labels.group}
      className="inline-flex rounded-xl border border-[#dce5df] bg-[#f4f7f5] p-1"
    >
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
