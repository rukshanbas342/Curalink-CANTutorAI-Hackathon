// One assistant answer: readable text, the choices it offers, and repeat / stop-speaking controls.
import type { VoiceAction } from "../../lib/voice-os/types";
import { Icon } from "../Icon";
import { button } from "../ui";

export type VoiceResponseLabels = { assistant: string; repeat: string; stopSpeaking: string };

export function VoiceResponse({
  text,
  language,
  actions = [],
  tone = "default",
  speaking = false,
  latest = true,
  onRepeat,
  onStopSpeaking,
  labels,
}: {
  text: string;
  /** Language code of the text. */
  language: string;
  actions?: VoiceAction[];
  tone?: "default" | "urgent";
  speaking?: boolean;
  /** Older answers are shown smaller and without action buttons. */
  latest?: boolean;
  onRepeat?: () => void;
  onStopSpeaking?: () => void;
  labels: VoiceResponseLabels;
}) {
  const urgent = tone === "urgent";
  if (!latest)
    return (
      <p lang={language} className="text-sm leading-6 text-slate-600">
        <span className="font-semibold text-slate-700">{labels.assistant}: </span>
        {text}
      </p>
    );
  return (
    <div
      className={`rounded-2xl p-4 md:p-5 ${urgent ? "border-2 border-red-600 bg-red-50" : "bg-[#f3faf8] border border-teal-100"}`}
    >
      <p
        className={`text-xs font-semibold uppercase tracking-wide ${urgent ? "text-red-800" : "text-teal-800"}`}
      >
        {urgent && <Icon name="alert" className="inline !w-4 !h-4 mr-1 -mt-0.5" />}
        {labels.assistant}
      </p>
      <p
        lang={language}
        className={`mt-2 text-lg leading-8 break-words ${urgent ? "text-red-950 font-medium" : "text-slate-900"}`}
      >
        {text}
      </p>
      {actions.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {actions.map((action, i) => (
            <button
              key={action.id}
              type="button"
              onClick={action.onSelect}
              className={`${button} ${i === 0 ? "bg-teal-800 text-white" : "border border-teal-200 bg-white text-teal-900"}`}
            >
              {action.label}
              {i === 0 && <Icon name="arrow" className="!w-4 !h-4" />}
            </button>
          ))}
        </div>
      )}
      {(onRepeat || onStopSpeaking) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {speaking ? (
            <button
              type="button"
              onClick={onStopSpeaking}
              className={`${button} !min-h-10 text-slate-700 hover:bg-white`}
            >
              <Icon name="stop" className="!w-4 !h-4" />
              {labels.stopSpeaking}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRepeat}
              className={`${button} !min-h-10 text-slate-700 hover:bg-white`}
            >
              <Icon name="volume" className="!w-4 !h-4" />
              {labels.repeat}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
