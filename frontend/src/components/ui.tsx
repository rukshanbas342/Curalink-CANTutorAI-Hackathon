// Shared styles and small building blocks used by both the doctor and patient views.
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

export const button =
  "min-h-11 rounded-lg px-4 text-sm font-medium inline-flex items-center justify-center gap-2 transition hover:brightness-95 focus-visible:ring-2 focus-visible:ring-teal-600 cursor-pointer";
export const panel = "rounded-xl border border-[#e6e9e7] bg-white";

export function Badge({ risk }: { risk: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap ${risk === "High risk" ? "bg-red-50 text-red-700" : risk === "Moderate" ? "bg-amber-50 text-amber-800" : "bg-teal-50 text-teal-800"}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {risk}
    </span>
  );
}

export function Modal({
  title,
  close,
  children,
  closeLabel = "Close dialog",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  /** Accessible name of the close button (pass a translation in the patient app). */
  closeLabel?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    ref.current?.focus();
    const listener = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab") {
        const nodes = ref.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),input,select,textarea,[tabindex="0"]',
        );
        if (!nodes?.length) return;
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", listener);
    return () => {
      document.removeEventListener("keydown", listener);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-5"
      onClick={close}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        onClick={(e) => e.stopPropagation()}
        className={`${panel} w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 shadow-xl`}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 id="dialog-title" className="text-xl font-semibold">
            {title}
          </h2>
          <button aria-label={closeLabel} className={button} onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
