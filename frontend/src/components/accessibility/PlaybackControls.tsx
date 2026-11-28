// Read-aloud controls: previous / play-pause-resume / next, repeat, slower, stop.
// Pure presentation: state comes in, callbacks go out.
import { Icon } from "../Icon";
import { button } from "../ui";

export type PlaybackControlLabels = {
  group: string;
  play: string;
  pause: string;
  resume: string;
  repeat: string;
  slow: string;
  normal: string;
  stop: string;
  previous: string;
  next: string;
};

export function PlaybackControls({
  state,
  slow,
  labels,
  onPlay,
  onPause,
  onResume,
  onRepeat,
  onToggleSlow,
  onStop,
  onPrevious,
  onNext,
  canPrevious = true,
  canNext = true,
  disabled = false,
}: {
  state: "idle" | "playing" | "paused";
  /** Whether slower playback is on. */
  slow: boolean;
  labels: PlaybackControlLabels;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onRepeat: () => void;
  onToggleSlow: () => void;
  onStop: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  canPrevious?: boolean;
  canNext?: boolean;
  disabled?: boolean;
}) {
  const secondary = `${button} border border-slate-200 bg-white text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed`;
  const main =
    state === "playing"
      ? { label: labels.pause, icon: "pause" as const, run: onPause }
      : state === "paused"
        ? { label: labels.resume, icon: "play" as const, run: onResume }
        : { label: labels.play, icon: "play" as const, run: onPlay };
  return (
    <div role="group" aria-label={labels.group} className="flex flex-wrap items-center gap-2">
      {onPrevious && (
        <button
          type="button"
          onClick={onPrevious}
          disabled={disabled || !canPrevious}
          aria-label={labels.previous}
          title={labels.previous}
          className={`${secondary} !px-3`}
        >
          <Icon name="previous" />
        </button>
      )}
      <button
        type="button"
        onClick={main.run}
        disabled={disabled}
        className={`${button} min-w-28 bg-teal-800 text-white disabled:bg-slate-200 disabled:text-slate-600`}
      >
        <Icon name={main.icon} />
        {main.label}
      </button>
      {onNext && (
        <button
          type="button"
          onClick={onNext}
          disabled={disabled || !canNext}
          aria-label={labels.next}
          title={labels.next}
          className={`${secondary} !px-3`}
        >
          <Icon name="next" />
        </button>
      )}
      <button type="button" onClick={onRepeat} disabled={disabled} className={secondary}>
        <Icon name="repeat" />
        {labels.repeat}
      </button>
      <button
        type="button"
        onClick={onToggleSlow}
        disabled={disabled}
        aria-pressed={slow}
        className={`${secondary} ${slow ? "!border-teal-700 !bg-teal-50 !text-teal-900" : ""}`}
      >
        <Icon name="slow" />
        {labels.slow}
      </button>
      <button
        type="button"
        onClick={onStop}
        disabled={disabled || state === "idle"}
        className={secondary}
      >
        <Icon name="stop" />
        {labels.stop}
      </button>
    </div>
  );
}
