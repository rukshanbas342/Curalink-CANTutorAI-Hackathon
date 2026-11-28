import { Icon } from "./Icon";
import { button } from "./ui";
import type { Role } from "../types";

export function RoleSwitch({ role, onChange }: { role: Role; onChange: (role: Role) => void }) {
  return (
    <div
      aria-label="Demo experience"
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
          {item} view
        </button>
      ))}
    </div>
  );
}
