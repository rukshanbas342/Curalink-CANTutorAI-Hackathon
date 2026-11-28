// Signed-in account name and Sign out, shown instead of the demo role switch.
import { useState } from "react";
import { Icon } from "../Icon";
import { button } from "../ui";

export function AccountMenu({
  name,
  roleLabel,
  onSignOut,
  signOutLabel = "Sign out",
}: {
  name: string;
  roleLabel: string;
  onSignOut: () => Promise<void> | void;
  signOutLabel?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <div className="flex items-center gap-2">
      <div className="hidden text-right sm:block min-w-0">
        <p className="max-w-[12rem] truncate text-sm font-semibold text-slate-800">{name}</p>
        <p className="text-xs text-slate-500">{roleLabel}</p>
      </div>
      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        onClick={async () => {
          setPending(true);
          try {
            await onSignOut();
          } finally {
            setPending(false);
          }
        }}
        className={`${button} border border-slate-200 bg-white text-slate-700 disabled:opacity-60`}
      >
        <Icon name="arrow" className="rotate-180 !w-4 !h-4" />
        {signOutLabel}
      </button>
    </div>
  );
}
