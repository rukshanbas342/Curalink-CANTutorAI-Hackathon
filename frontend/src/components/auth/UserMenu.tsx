// Avatar button with an account menu (Settings, Sign out, …). Follows the WAI-ARIA menu button
// pattern: Enter/Space/ArrowDown open and focus the first item; ArrowUp/ArrowDown/Home/End move;
// Escape closes and returns focus to the button; Tab or a click outside closes.
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon, type IconName } from "../Icon";

export type UserMenuItem = {
  id: string;
  label: string;
  icon: IconName;
  onSelect: () => void | Promise<void>;
  /** Marks the item for the page currently shown (e.g. Settings). */
  current?: boolean;
};

/** "Margaret Wilson" → "MW", "Dr. Sarah Chen" → "SC" (titles are skipped). */
export const initialsOf = (name: string) =>
  name
    .trim()
    .replace(/^(dr|dre|dra|mr|mrs|ms|mx)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((_, i, all) => i === 0 || i === all.length - 1)
    .join("")
    .toUpperCase() || "?";

export function UserMenu({
  name,
  subtitle,
  items,
  buttonLabel,
}: {
  name: string;
  /** Shown under the name inside the menu, e.g. "Patient". */
  subtitle?: string;
  items: UserMenuItem[];
  /** Accessible name of the avatar button, e.g. "Account menu for Margaret Wilson". */
  buttonLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusAfterOpen = useRef<"first" | "last">("first");

  useEffect(() => {
    if (!open) return;
    const target = focusAfterOpen.current === "last" ? items.length - 1 : 0;
    itemRefs.current[target]?.focus();
    const onPointerDown = (e: PointerEvent) => {
      const node = e.target as Node;
      if (!menuRef.current?.contains(node) && !buttonRef.current?.contains(node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, items.length]);

  const openMenu = (focus: "first" | "last" = "first") => {
    focusAfterOpen.current = focus;
    setOpen(true);
  };
  const close = (returnFocus = true) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  };

  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      openMenu("first");
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      openMenu("last");
    }
  };
  const onMenuKey = (e: KeyboardEvent) => {
    const index = itemRefs.current.findIndex((el) => el === document.activeElement);
    const move = (to: number) => {
      e.preventDefault();
      itemRefs.current[(to + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") move(index + 1);
    else if (e.key === "ArrowUp") move(index - 1);
    else if (e.key === "Home") move(0);
    else if (e.key === "End") move(items.length - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") setOpen(false);
  };

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={buttonLabel}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onButtonKey}
        className={`flex h-11 items-center gap-1 rounded-full border bg-white pl-1 pr-2 cursor-pointer border-[var(--control-border,#73857f)] hover:border-teal-700 ${open ? "border-teal-700" : ""}`}
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-800 text-sm font-semibold text-white"
        >
          {initialsOf(name)}
        </span>
        <Icon
          name="chevron"
          className={`!w-4 !h-4 text-slate-600 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={buttonLabel}
          onKeyDown={onMenuKey}
          className="absolute right-0 z-40 mt-2 w-64 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[var(--control-border,#73857f)] bg-white py-2 shadow-xl"
        >
          <div
            className="flex items-center gap-3 border-b border-slate-200 px-4 pb-3 pt-1"
            role="none"
          >
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-800 text-sm font-semibold text-white"
            >
              {initialsOf(name)}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-semibold text-slate-900">{name}</span>
              {subtitle && <span className="block text-sm text-slate-600">{subtitle}</span>}
            </span>
          </div>
          {items.map((item, i) => (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={!!busy}
              aria-current={item.current ? "page" : undefined}
              onClick={async () => {
                setBusy(item.id);
                try {
                  close();
                  await item.onSelect();
                } finally {
                  setBusy("");
                }
              }}
              className={`flex min-h-12 w-full items-center gap-3 px-4 text-left text-sm font-medium hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-offset-[-3px] cursor-pointer disabled:opacity-60 ${item.current ? "text-teal-900" : "text-slate-800"}`}
            >
              <Icon name={item.icon} className="text-slate-600" />
              <span className="flex-1 break-words">{item.label}</span>
              {item.current && <Icon name="check" className="!w-4 !h-4 text-teal-800" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
