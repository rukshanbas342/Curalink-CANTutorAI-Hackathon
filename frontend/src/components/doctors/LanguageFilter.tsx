// Multi-select list of spoken languages. Each option shows the language in its own script
// plus its name in the interface language, e.g. "ਪੰਜਾਬੀ · Pendjabi".
export type LanguageFilterOption = { code: string; nativeName: string; localizedName: string };

export function LanguageFilter({
  options,
  selected,
  onChange,
  legend,
  help,
}: {
  options: LanguageFilterOption[];
  selected: string[];
  onChange: (codes: string[]) => void;
  legend: string;
  help?: string;
}) {
  const toggle = (code: string) =>
    onChange(selected.includes(code) ? selected.filter((c) => c !== code) : [...selected, code]);
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-slate-800">{legend}</legend>
      {help && <p className="text-xs text-slate-600 mt-1">{help}</p>}
      <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
        {options.map((o) => (
          <label
            key={o.code}
            className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-slate-50 ${selected.includes(o.code) ? "text-teal-900 font-medium" : "text-slate-700"}`}
          >
            <input
              type="checkbox"
              checked={selected.includes(o.code)}
              onChange={() => toggle(o.code)}
              className="h-5 w-5 shrink-0 accent-teal-700"
            />
            <span className="min-w-0 break-words">
              <span lang={o.code}>{o.nativeName}</span>
              {o.localizedName !== o.nativeName && (
                <span className="text-slate-500"> · {o.localizedName}</span>
              )}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
