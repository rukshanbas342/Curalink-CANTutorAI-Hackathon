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
}: {
  value: string;
  options: LanguageOption[];
  onChange: (code: string) => void;
  /** Visible to screen readers; the globe icon is the visual label. */
  label: string;
  id?: string;
  className?: string;
}) {
  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon name="globe" className="pointer-events-none absolute left-3 text-teal-800 !w-4 !h-4" />
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 max-w-[12rem] appearance-none truncate rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-sm font-medium text-slate-800 hover:border-teal-600 cursor-pointer"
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
        className="pointer-events-none absolute right-2.5 text-slate-500 !w-4 !h-4"
      />
    </div>
  );
}
