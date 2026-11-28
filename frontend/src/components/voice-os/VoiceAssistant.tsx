// CuraLink Voice OS dialog: microphone, live transcript, transcript review, answers,
// text input, and repeat / retry / stop controls. A bottom sheet on phones, a side panel on
// larger screens. Pure presentation: wire it to useVoiceAssistant() (or a real Voice OS).
import { useRef, useState } from "react";
import type { VoiceState, VoiceTurn } from "../../lib/voice-os/types";
import { VoiceTranscript, type VoiceTranscriptLabels } from "../accessibility/VoiceTranscript";
import { useFocusTrap } from "../accessibility/useFocusTrap";
import { Icon } from "../Icon";
import { button } from "../ui";
import { VoiceInteraction, type VoiceInteractionLabels } from "./VoiceInteraction";
import { VoiceResponse, type VoiceResponseLabels } from "./VoiceResponse";

export type VoiceAssistantLabels = {
  title: string;
  speakIn: string;
  subtitle: string;
  close: string;
  mode: string;
  you: string;
  tryOne: string;
  typeLabel: string;
  typePlaceholder: string;
  send: string;
  readAnswers: string;
  interaction: VoiceInteractionLabels;
  transcript: VoiceTranscriptLabels;
  response: VoiceResponseLabels;
};

export function VoiceAssistant({
  open,
  onClose,
  state,
  transcript,
  onTranscriptChange,
  turns,
  speaking,
  speakReplies,
  onSpeakRepliesChange,
  onStart,
  onStop,
  onSubmit,
  onRetry,
  onRepeat,
  onStopSpeaking,
  examples,
  errorHelp,
  speakLanguage,
  speakOptions,
  onSpeakLanguageChange,
  labels,
}: {
  open: boolean;
  onClose: () => void;
  state: VoiceState;
  transcript: string;
  onTranscriptChange: (text: string) => void;
  turns: VoiceTurn[];
  speaking: boolean;
  speakReplies: boolean;
  onSpeakRepliesChange: (on: boolean) => void;
  onStart: () => void;
  onStop: () => void;
  /** Send typed text or a reviewed transcript. */
  onSubmit: (text: string) => void;
  onRetry: () => void;
  onRepeat: () => void;
  onStopSpeaking: () => void;
  /** Example requests, shown before the first turn. Selecting one sends it. */
  examples: string[];
  /** Specific advice when listening failed; replaces the generic "try again" text. */
  errorHelp?: string;
  /** Language the patient speaks and hears, which may differ from the interface. */
  speakLanguage: string;
  speakOptions: { code: string; label: string }[];
  onSpeakLanguageChange: (code: string) => void;
  labels: VoiceAssistantLabels;
}) {
  const micRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useFocusTrap<HTMLDivElement>(open, onClose, micRef);
  const [typed, setTyped] = useState("");
  if (!open) return null;

  const lastAssistant = [...turns].reverse().find((t) => t.role === "assistant");
  const history = turns.filter((t) => t !== lastAssistant);
  const lastPatient = [...turns].reverse().find((t) => t.role === "patient");

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 sm:items-stretch sm:justify-end"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="voice-os-title"
        aria-describedby="voice-os-subtitle"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-2xl sm:max-h-none sm:max-w-md sm:rounded-none sm:rounded-l-3xl"
      >
        <header className="flex items-start gap-3 border-b border-slate-100 p-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-800">
            <Icon name="voice" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="voice-os-title" className="text-lg font-semibold">
              {labels.title}
            </h2>
            <p id="voice-os-subtitle" className="text-sm text-slate-600">
              {labels.subtitle} · <span className="text-teal-800">{labels.mode}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className={`${button} !px-3 hover:bg-slate-100`}
          >
            <Icon name="close" />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <label className="flex min-h-11 items-center justify-between gap-3 text-sm font-semibold text-slate-700">
            {labels.speakIn}
            <select
              value={speakLanguage}
              onChange={(e) => onSpeakLanguageChange(e.target.value)}
              className="min-h-11 rounded-xl border border-slate-300 bg-white px-3 text-base font-normal"
            >
              {speakOptions.map((o) => (
                <option key={o.code} value={o.code} lang={o.code}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          {history.length > 0 && (
            <ol className="space-y-2 border-b border-slate-100 pb-4">
              {history.map((turn) => (
                <li key={turn.id}>
                  {turn.role === "patient" ? (
                    <p className="text-sm leading-6 text-slate-600">
                      <span className="font-semibold text-slate-700">{labels.you}: </span>
                      {turn.text}
                    </p>
                  ) : (
                    <VoiceResponse
                      text={turn.text}
                      language={turn.language}
                      latest={false}
                      labels={labels.response}
                    />
                  )}
                </li>
              ))}
            </ol>
          )}

          {lastAssistant &&
            lastAssistant.role === "assistant" &&
            state !== "listening" &&
            state !== "transcript" && (
              <VoiceResponse
                text={lastAssistant.text}
                language={lastAssistant.language}
                actions={lastAssistant.actions}
                tone={lastAssistant.tone}
                speaking={speaking}
                onRepeat={onRepeat}
                onStopSpeaking={onStopSpeaking}
                labels={labels.response}
              />
            )}

          {state === "processing" && lastPatient && (
            <p className="text-right text-base text-slate-700">
              <span className="sr-only">{labels.you}: </span>“{lastPatient.text}”
            </p>
          )}

          {state === "transcript" ? (
            <VoiceTranscript
              text={transcript}
              onChange={onTranscriptChange}
              onContinue={() => onSubmit(transcript)}
              onRetry={onRetry}
              labels={labels.transcript}
            />
          ) : (
            <div className="py-2">
              <VoiceInteraction
                state={state}
                labels={errorHelp ? { ...labels.interaction, errorHelp } : labels.interaction}
                onStart={onStart}
                onStop={onStop}
                onRetry={onRetry}
                micRef={micRef}
              />
              {state === "listening" && (
                <div className="mt-4">
                  <VoiceTranscript text={transcript} live labels={labels.transcript} />
                </div>
              )}
            </div>
          )}

          {turns.length === 0 && state !== "listening" && state !== "transcript" && (
            <div>
              <h3 className="text-sm font-semibold text-slate-700">{labels.tryOne}</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {examples.map((example) => (
                  <li key={example}>
                    <button
                      type="button"
                      lang={speakLanguage}
                      onClick={() => onSubmit(example)}
                      className="min-h-11 rounded-full border border-slate-200 px-4 py-2 text-left text-sm text-slate-700 hover:border-teal-600 hover:bg-teal-50"
                    >
                      “{example}”
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <footer className="border-t border-slate-100 p-4 space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!typed.trim()) return;
              onSubmit(typed);
              setTyped("");
            }}
            className="flex gap-2"
          >
            <label htmlFor="voice-os-text" className="sr-only">
              {labels.typeLabel}
            </label>
            <input
              id="voice-os-text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={labels.typePlaceholder}
              lang={speakLanguage}
              autoComplete="off"
              className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-base"
            />
            <button
              type="submit"
              disabled={!typed.trim() || state === "processing"}
              className={`${button} bg-teal-800 text-white disabled:bg-slate-200 disabled:text-slate-600`}
            >
              <Icon name="send" />
              <span className="sr-only sm:not-sr-only">{labels.send}</span>
            </button>
          </form>
          <label className="flex min-h-11 items-center gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={speakReplies}
              onChange={(e) => onSpeakRepliesChange(e.target.checked)}
              className="h-5 w-5 accent-teal-700"
            />
            {labels.readAnswers}
          </label>
        </footer>
      </div>
    </div>
  );
}
