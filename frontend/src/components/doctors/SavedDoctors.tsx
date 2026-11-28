// Saved doctors list with an empty state. Pass DoctorCard elements as children.
import type { ReactNode } from "react";
import { Icon } from "../Icon";
import { button } from "../ui";

export function SavedDoctors({
  count,
  children,
  labels,
  onBrowse,
}: {
  count: number;
  children: ReactNode;
  labels: { title: string; emptyTitle: string; emptyText: string; browse: string };
  onBrowse: () => void;
}) {
  return (
    <section aria-labelledby="saved-doctors-title">
      <h2 id="saved-doctors-title" className="text-xl font-semibold mb-4">
        {labels.title} <span className="text-slate-500 font-normal">({count})</span>
      </h2>
      {count === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <Icon name="heart" className="!w-7 !h-7" />
          </span>
          <h3 className="mt-4 font-semibold">{labels.emptyTitle}</h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-slate-600">{labels.emptyText}</p>
          <button
            type="button"
            onClick={onBrowse}
            className={`${button} mt-5 bg-teal-700 text-white`}
          >
            <Icon name="search" />
            {labels.browse}
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">{children}</div>
      )}
    </section>
  );
}
