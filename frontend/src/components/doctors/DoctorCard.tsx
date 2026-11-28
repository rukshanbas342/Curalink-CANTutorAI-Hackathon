// Doctor card with save (heart) toggle. Shows only what the directory provides.
import { useState } from "react";
import { Icon } from "../Icon";
import { button } from "../ui";

export type DoctorCardLabels = {
  save: string;
  unsave: string;
  availability: string;
  portrait: string;
  speaksYours: string;
};

function DoctorPortrait({
  image,
  alt,
  className = "",
}: {
  image: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  // No photo, or it failed to load: show the illustrated placeholder.
  return failed || !image ? (
    <span className={`flex items-center justify-center bg-[#d5eeea] text-teal-900 ${className}`}>
      <svg viewBox="0 0 80 80" className="w-full h-full" role="img" aria-label={alt}>
        <circle cx="40" cy="28" r="14" fill="#76b5aa" />
        <path d="M12 80V64a28 28 0 0 1 56 0v16" fill="#76b5aa" />
      </svg>
    </span>
  ) : (
    <img
      src={image}
      alt={alt}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}

export function DoctorCard({
  name,
  specialty,
  languages,
  image,
  speaksPatientLanguage = false,
  saved,
  onToggleSave,
  onViewAvailability,
  labels,
}: {
  name: string;
  /** Translated specialty. */
  specialty: string;
  /** Translated, human-readable language list, e.g. "Speaks English, French". */
  languages: string;
  image: string;
  /** Highlights doctors who share at least one of the patient's spoken languages. */
  speaksPatientLanguage?: boolean;
  saved: boolean;
  onToggleSave: () => void;
  onViewAvailability?: () => void;
  labels: DoctorCardLabels;
}) {
  return (
    <article className="flex overflow-hidden rounded-2xl border border-slate-200 bg-white min-h-44">
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-teal-900 break-words">{specialty}</p>
            <h3 className="mt-1 text-xl font-semibold break-words">{name}</h3>
          </div>
          <button
            type="button"
            onClick={onToggleSave}
            aria-pressed={saved}
            aria-label={saved ? labels.unsave : labels.save}
            title={saved ? labels.unsave : labels.save}
            className={`-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full cursor-pointer hover:bg-rose-50 ${saved ? "text-rose-600" : "text-slate-500"}`}
          >
            <Icon name="heart" filled={saved} className="!w-6 !h-6" />
          </button>
        </div>
        <p className="mt-2 text-sm text-slate-600 break-words">{languages}</p>
        {speaksPatientLanguage && (
          <p className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-md bg-teal-50 px-2 py-1 text-xs font-medium text-teal-900">
            <Icon name="check" className="!w-3.5 !h-3.5" />
            {labels.speaksYours}
          </p>
        )}
        {onViewAvailability && (
          <button
            type="button"
            onClick={onViewAvailability}
            className={`${button} mt-auto self-start bg-teal-700 text-white !mt-4`}
          >
            {labels.availability}
            <Icon name="arrow" className="!w-4 !h-4" />
          </button>
        )}
      </div>
      <DoctorPortrait image={image} alt={labels.portrait} className="w-[32%] max-w-40 shrink-0" />
    </article>
  );
}
