// Interface-language picker. Each option is written in its own script (Français, ਪੰਜਾਬੀ, हिन्दी)
// so a patient can find their language without reading the current one.
// A native <select> is used on purpose: it is keyboard, screen-reader and touch friendly everywhere.
import { Icon } from "../Icon";

export type LanguageOption = {
  code: string;
  /** Name in the language's own writing system. */
  nativeName: string;
  /** Optional name in the current interface language, shown after the native name. */
  localizedName?: string;
};

export function LanguageSelector({
  value,
  options,
  onChange,
  label,
  id = "interface-language",
  className = "",
  compact = false,
}: {
  value: string;
  options: LanguageOption[];
  onChange: (code: string) => void;
  /** Visible to screen readers; the globe icon is the visual label. */
  label: string;
  id?: string;
  className?: string;
  /** Narrower control for the header. */
  compact?: boolean;
}) {
  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon
        name="globe"
        className={`pointer-events-none absolute text-teal-800 !w-4 !h-4 ${compact ? "left-2 sm:left-2.5" : "left-3"}`}
      />
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`min-h-11 appearance-none truncate rounded-xl border border-[var(--control-border,#73857f)] bg-white text-sm font-medium text-slate-800 hover:border-teal-700 cursor-pointer ${compact ? "w-[7.5rem] pl-7 pr-6 sm:w-[7.75rem] sm:pl-8 sm:pr-7" : "max-w-[12rem] pl-9 pr-8"}`}
      >
        {options.map((o) => (
          <option key={o.code} value={o.code} lang={o.code}>
            {o.localizedName && o.localizedName !== o.nativeName
              ? `${o.nativeName} · ${o.localizedName}`
              : o.nativeName}
          </option>
        ))}
      </select>
      <Icon
        name="chevron"
        className={`pointer-events-none absolute text-slate-600 !w-4 !h-4 ${compact ? "right-1.5 sm:right-2" : "right-2.5"}`}
      />
    </div>
  );
}
