// Filter control for doctor search: specialties and spoken languages (multi-select), active
// filters as removable chips, and "Clear all". No "All" option: nothing selected = everything.
// Collapsible on phones and tablets so it doesn't push results off screen; a sidebar on desktop.
import { useState } from "react";
import { Icon } from "../Icon";
import { button } from "../ui";
import { LanguageFilter, type LanguageFilterOption } from "./LanguageFilter";

export type DoctorFilterLabels = {
  filters: string;
  /** e.g. "Filters (2)". */
  filtersWithCount: string;
  specialty: string;
  languages: string;
  languagesHelp: string;
  clearAll: string;
  activeFilters: string;
  removeFilter: (label: string) => string;
};

export type FilterChip = { key: string; label: string; lang?: string; onRemove: () => void };

export function DoctorFilters({
  specialties,
  selectedSpecialties,
  onSpecialtiesChange,
  languages,
  selectedLanguages,
  onLanguagesChange,
  onClearAll,
  chips,
  labels,
}: {
  specialties: { value: string; label: string }[];
  selectedSpecialties: string[];
  onSpecialtiesChange: (values: string[]) => void;
  languages: LanguageFilterOption[];
  selectedLanguages: string[];
  onLanguagesChange: (codes: string[]) => void;
  onClearAll: () => void;
  /** Active filters to show as chips (built by the caller so labels are translated). */
  chips: FilterChip[];
  labels: DoctorFilterLabels;
}) {
  const [open, setOpen] = useState(false);
  const toggleSpecialty = (value: string) =>
    onSpecialtiesChange(
      selectedSpecialties.includes(value)
        ? selectedSpecialties.filter((v) => v !== value)
        : [...selectedSpecialties, value],
    );

  return (
    <>
      {/* Mobile/tablet trigger. Hidden on desktop where the panel is always shown. */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls="doctor-filter-panel"
        onClick={() => setOpen(!open)}
        className={`${button} lg:hidden border ${chips.length ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-300 bg-white"}`}
      >
        <Icon name="filter" />
        {chips.length ? labels.filtersWithCount : labels.filters}
        <Icon name="chevron" className={`!w-4 !h-4 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {chips.length > 0 && (
        <div
          className="w-full flex flex-wrap items-center gap-2 lg:hidden"
          aria-label={labels.activeFilters}
          role="group"
        >
          {chips.map((chip) => (
            <Chip key={chip.key} chip={chip} removeLabel={labels.removeFilter(chip.label)} />
          ))}
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-11 px-2 text-sm font-medium text-teal-800 underline underline-offset-2 cursor-pointer"
          >
            {labels.clearAll}
          </button>
        </div>
      )}

      <section
        id="doctor-filter-panel"
        aria-label={labels.filters}
        className={`${open ? "block" : "hidden"} lg:block w-full rounded-2xl border border-slate-200 bg-white p-4 max-h-[60vh] overflow-y-auto lg:max-h-none lg:overflow-visible`}
      >
        <div className="hidden lg:flex items-center justify-between gap-2 mb-3">
          <h3 className="font-semibold flex items-center gap-2">
            <Icon name="filter" className="!w-4 !h-4" />
            {labels.filters}
          </h3>
          {chips.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="min-h-11 px-2 text-sm font-medium text-teal-800 underline underline-offset-2 cursor-pointer"
            >
              {labels.clearAll}
            </button>
          )}
        </div>
        {chips.length > 0 && (
          <div
            className="hidden lg:flex flex-wrap gap-2 mb-4"
            role="group"
            aria-label={labels.activeFilters}
          >
            {chips.map((chip) => (
              <Chip key={chip.key} chip={chip} removeLabel={labels.removeFilter(chip.label)} />
            ))}
          </div>
        )}
        <fieldset>
          <legend className="text-sm font-semibold text-slate-800">{labels.specialty}</legend>
          <div className="mt-2 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {specialties.map((s) => (
              <label
                key={s.value}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <input
                  type="checkbox"
                  checked={selectedSpecialties.includes(s.value)}
                  onChange={() => toggleSpecialty(s.value)}
                  className="h-5 w-5 shrink-0 accent-teal-700"
                />
                <span className="min-w-0 break-words">{s.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 border-t border-slate-100 pt-4">
          <LanguageFilter
            options={languages}
            selected={selectedLanguages}
            onChange={onLanguagesChange}
            legend={labels.languages}
            help={labels.languagesHelp}
          />
        </div>
      </section>
    </>
  );
}

function Chip({ chip, removeLabel }: { chip: FilterChip; removeLabel: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full border border-teal-200 bg-teal-50 pl-3 text-sm text-teal-900">
      <span lang={chip.lang} className="truncate">
        {chip.label}
      </span>
      <button
        type="button"
        onClick={chip.onRemove}
        aria-label={removeLabel}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-teal-100 cursor-pointer"
      >
        <Icon name="close" className="!w-4 !h-4" />
      </button>
    </span>
  );
}
