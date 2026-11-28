// The microphone and its state: ready, listening, processing, permission denied, unsupported,
// error. Every state has a visible text label and is announced to screen readers.
import type { Ref } from "react";
import type { VoiceState } from "../../lib/voice-os/types";
import { Icon } from "../Icon";
import { button } from "../ui";
import { VoiceWaveform } from "./VoiceWaveform";

export type VoiceInteractionLabels = {
  ready: string;
  listening: string;
  processing: string;
  transcript: string;
  permission: string;
  permissionHelp: string;
  unsupported: string;
  error: string;
  errorHelp: string;
  start: string;
  stop: string;
  retry: string;
};

export function VoiceInteraction({
  state,
  labels,
  onStart,
  onStop,
  onRetry,
  micRef,
}: {
  state: VoiceState;
  labels: VoiceInteractionLabels;
  onStart: () => void;
  onStop: () => void;
  onRetry: () => void;
  micRef?: Ref<HTMLButtonElement>;
}) {
  const listening = state === "listening";
  const processing = state === "processing";
  const blocked = state === "permission-denied" || state === "unsupported";
  const heading = {
    ready: labels.ready,
    listening: labels.listening,
    processing: labels.processing,
    response: labels.ready,
    transcript: labels.transcript,
    "permission-denied": labels.permission,
    unsupported: labels.unsupported,
    error: labels.error,
  }[state];
  const help =
    state === "permission-denied"
      ? labels.permissionHelp
      : state === "error"
        ? labels.errorHelp
        : "";

  return (
    <div className="flex flex-col items-center text-center">
      <button
        ref={micRef}
        type="button"
        onClick={listening ? onStop : blocked || state === "error" ? onRetry : onStart}
        disabled={processing || state === "unsupported"}
        aria-label={
          listening
            ? labels.stop
            : state === "error" || state === "permission-denied"
              ? labels.retry
              : labels.start
        }
        className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white transition disabled:cursor-not-allowed ${
          listening
            ? "bg-red-600 curalink-pulse"
            : blocked
              ? "bg-slate-400"
              : processing
                ? "bg-teal-600"
                : "bg-teal-800 hover:bg-teal-700"
        }`}
      >
        {processing ? (
          <span className="h-8 w-8 rounded-full border-4 border-white/40 border-t-white animate-spin motion-reduce:animate-none" />
        ) : (
          <Icon name={listening ? "stop" : "voice"} className="!w-8 !h-8" />
        )}
      </button>
      <VoiceWaveform active={listening} className="mt-4 w-40" />
      <p role="status" aria-live="polite" className="mt-2 text-lg font-semibold text-slate-900">
        {heading}
      </p>
      {help && <p className="mt-1 max-w-md text-sm leading-6 text-slate-600">{help}</p>}
      {(state === "error" || state === "permission-denied") && (
        <button
          type="button"
          onClick={onRetry}
          className={`${button} mt-3 border border-slate-200 bg-white`}
        >
          <Icon name="repeat" />
          {labels.retry}
        </button>
      )}
    </div>
  );
}
