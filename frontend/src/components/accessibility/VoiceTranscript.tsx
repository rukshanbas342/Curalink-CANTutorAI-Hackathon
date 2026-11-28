// Shows what the assistant heard. While listening it is a live caption; afterwards the patient
// can correct it before anything happens ("always review before important actions").
import { useEffect, useRef } from "react";
import { Icon } from "../Icon";
import { button } from "../ui";

export type VoiceTranscriptLabels = {
  heading: string;
  help: string;
  field: string;
  continue: string;
  retry: string;
};

export function VoiceTranscript({
  text,
  live = false,
  onChange,
  onContinue,
  onRetry,
  labels,
}: {
  text: string;
  /** Live caption while the microphone is on (read-only). */
  live?: boolean;
  onChange?: (text: string) => void;
  onContinue?: () => void;
  onRetry?: () => void;
  labels: VoiceTranscriptLabels;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!live) field.current?.focus();
  }, [live]);

  if (live)
    return (
      <p
        aria-live="polite"
        className="min-h-14 text-xl leading-8 text-slate-800 text-center break-words"
      >
        {text || "…"}
      </p>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onContinue?.();
      }}
      className="rounded-2xl border border-teal-200 bg-[#f3faf8] p-4"
    >
      <h3 className="font-semibold">{labels.heading}</h3>
      <p className="text-sm text-slate-600 mt-1">{labels.help}</p>
      <label className="block text-sm font-medium mt-3" htmlFor="voice-transcript">
        {labels.field}
      </label>
      <textarea
        id="voice-transcript"
        ref={field}
        value={text}
        rows={2}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onContinue?.();
          }
        }}
        className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-base leading-7 resize-y"
      />
      <div className="flex flex-wrap gap-2 mt-3">
        <button
          type="submit"
          disabled={!text.trim()}
          className={`${button} bg-teal-800 text-white disabled:bg-slate-200 disabled:text-slate-600`}
        >
          <Icon name="check" />
          {labels.continue}
        </button>
        <button
          type="button"
          onClick={onRetry}
          className={`${button} border border-slate-200 bg-white`}
        >
          <Icon name="voice" />
          {labels.retry}
        </button>
      </div>
    </form>
  );
}
