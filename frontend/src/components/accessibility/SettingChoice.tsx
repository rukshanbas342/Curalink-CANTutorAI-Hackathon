// One setting as a group of large, touch-friendly choices. Built on native radio inputs, so
// arrow keys, screen readers and forms all work as expected.
import { useId, type ReactNode } from "react";
import { Icon } from "../Icon";

export type SettingOption<T extends string> = {
  value: T;
  label: string;
  /** Optional visual sample, e.g. "Aa" at the size it selects. */
  preview?: ReactNode;
};

export function SettingChoice<T extends string>({
  legend,
  help,
  value,
  options,
  onChange,
}: {
  legend: string;
  help?: string;
  value: T;
  options: SettingOption<T>[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  const helpId = useId();
  return (
    <fieldset aria-describedby={help ? helpId : undefined} className="min-w-0">
      <legend className="text-base font-semibold text-slate-900">{legend}</legend>
      {help && (
        <p id={helpId} className="mt-1 text-sm text-slate-600">
          {help}
        </p>
      )}
      <div
        className={`mt-3 grid gap-2 ${options.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
      >
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              className={`relative flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 px-4 py-3 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700 ${
                selected
                  ? "border-teal-700 bg-teal-50 text-teal-900"
                  : "border-slate-200 bg-white text-slate-800 hover:border-slate-400"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  selected ? "border-teal-700 bg-teal-700 text-white" : "border-slate-400"
                }`}
              >
                {selected && <Icon name="check" className="!w-3 !h-3" />}
              </span>
              {option.preview && (
                <span aria-hidden="true" className="shrink-0">
                  {option.preview}
                </span>
              )}
              <span className="min-w-0 break-words font-medium">{option.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
