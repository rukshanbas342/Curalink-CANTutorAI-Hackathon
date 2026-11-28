// Floating microphone that opens CuraLink Voice OS from any patient screen.
import type { Ref } from "react";
import { Icon } from "../Icon";

export function VoiceAssistantButton({
  label,
  onClick,
  expanded,
  ref,
}: {
  /** Accessible name and visible label on wider screens. */
  label: string;
  onClick: () => void;
  /** Whether the assistant dialog is open. */
  expanded: boolean;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-haspopup="dialog"
      aria-expanded={expanded}
      aria-label={label}
      className="fixed bottom-5 right-5 z-40 flex min-h-14 items-center gap-2 rounded-full bg-teal-800 pl-4 pr-4 sm:pr-5 text-white shadow-lg shadow-teal-900/20 hover:bg-teal-700 cursor-pointer"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
        <Icon name="voice" className="!w-5 !h-5" />
      </span>
      <span
        aria-hidden="true"
        className="hidden sm:inline text-sm font-semibold max-w-[14rem] truncate"
      >
        {label}
      </span>
    </button>
  );
}
