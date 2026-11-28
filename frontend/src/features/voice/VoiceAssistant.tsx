// Ready-made voice assistant panel for the discharge reader.
// Every voice command also has a button, and the text box accepts typing or VoiceOS dictation.
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { STRINGS } from "./strings.ts";
import { useVoiceAssistant, type VoiceAssistantOptions } from "./useVoiceAssistant.ts";

export type VoiceAssistantProps = VoiceAssistantOptions & { className?: string };

const DICTATION_SEND_DELAY_MS = 800;

export function VoiceAssistant({ className = "", ...options }: VoiceAssistantProps) {
  const va = useVoiceAssistant(options);
  const S = STRINGS[options.language].ui;
  const [draft, setDraft] = useState("");
  const autoSend = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(autoSend.current ?? undefined), []);

  const send = (text: string) => {
    clearTimeout(autoSend.current ?? undefined);
    va.sendText(text);
    setDraft("");
  };

  // Dictation tools (including VoiceOS) insert whole phrases at once rather than single
  // keystrokes. Send those automatically after a short pause; typed text waits for Enter.
  const onDraftChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setDraft(value);
    clearTimeout(autoSend.current ?? undefined);
    const input = e.nativeEvent as InputEvent;
    const inserted = input.inputType?.startsWith("insert") ?? false;
    const phrase = input.inputType !== "insertText" || (input.data?.length ?? 0) > 1;
    if (inserted && phrase && value.trim())
      autoSend.current = setTimeout(() => send(value), DICTATION_SEND_DELAY_MS);
  };

  const busy = va.phase === "submitting";
  const statusTone =
    va.status === "listening"
      ? "bg-teal-700 text-white"
      : va.status === "mic-denied" || va.status === "error"
        ? "bg-red-50 text-red-700"
        : "bg-slate-100 text-slate-700";

  return (
    <section aria-label={S.title} lang={options.language} className={`${panel} p-5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold flex items-center gap-2">
          <Icon name="voice" className="text-teal-800" />
          {S.title}
        </h2>
        <span role="status" className={`rounded-md px-2 py-1 text-xs font-medium ${statusTone}`}>
          {S.status[va.status]}
        </span>
      </div>

      <div className="flex flex-wrap gap-2 mt-4">
        {va.canListen && (
          <button
            type="button"
            aria-pressed={va.status === "listening"}
            onClick={va.status === "listening" ? va.stopListening : va.startListening}
            disabled={busy}
            className={`${button} ${va.status === "listening" ? "bg-red-600 text-white" : "bg-teal-800 text-white"} disabled:opacity-60`}
          >
            <Icon name="voice" />
            {va.status === "listening" ? S.stopListening : S.listen}
          </button>
        )}
        <button type="button" onClick={va.stop} className={`${button} border border-slate-300`}>
          <Icon name="close" />
          {S.stop}
        </button>
      </div>

      {!va.canListen && <p className="text-sm text-slate-600 mt-3">{S.noMic}</p>}
      {va.status === "mic-denied" && <p className="text-sm text-red-700 mt-3">{S.micDenied}</p>}
      {va.error && va.status !== "mic-denied" && (
        <p className="text-sm text-red-700 mt-3">{va.error}</p>
      )}

      {va.transcript && (
        <p className="text-sm text-slate-600 mt-4">
          <span className="font-medium">{S.youSaid}:</span> “{va.transcript}”
        </p>
      )}

      <div aria-live="polite" className="rounded-xl bg-[#edf5f0] p-4 mt-4 space-y-2">
        {va.messages.map((m, i) => (
          <p key={i} lang={m.lang} className="text-base leading-7 whitespace-pre-line">
            {m.text}
          </p>
        ))}
      </div>

      {va.confirmation && (
        <div className="rounded-xl border border-teal-200 p-4 mt-4">
          <h3 className="font-semibold">{S.confirmTitle}</h3>
          <dl className="text-sm mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
            <dt className="text-slate-600">{S.clinician}</dt>
            <dd>{va.confirmation.clinicianName}</dd>
            <dt className="text-slate-600">{S.clinic}</dt>
            <dd>{va.confirmation.clinic}</dd>
            <dt className="text-slate-600">{S.when}</dt>
            <dd>
              {va.confirmation.when} ({va.confirmation.timeZone})
            </dd>
          </dl>
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              type="button"
              onClick={va.confirm}
              disabled={busy}
              className={`${button} bg-teal-800 text-white disabled:opacity-60`}
            >
              <Icon name="check" />
              {S.confirm}
            </button>
            <button
              type="button"
              onClick={va.change}
              disabled={busy}
              className={`${button} border border-slate-300 disabled:opacity-60`}
            >
              {S.change}
            </button>
            <button
              type="button"
              onClick={va.cancel}
              disabled={busy}
              className={`${button} border border-slate-300 disabled:opacity-60`}
            >
              {S.cancel}
            </button>
          </div>
        </div>
      )}

      {va.options.length > 0 && (
        <ol className="mt-4 space-y-2">
          {va.options.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                onClick={() => va.choose(i + 1)}
                className={`${button} w-full justify-start border border-teal-700 text-teal-900 text-left`}
              >
                {i + 1}. {label}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={va.cancel} className={`${button} text-slate-700`}>
              {S.cancel}
            </button>
          </li>
        </ol>
      )}

      <div className="flex flex-wrap gap-2 mt-4">
        <button
          type="button"
          onClick={va.readFollowUp}
          disabled={busy}
          className={`${button} border border-slate-300 disabled:opacity-60`}
        >
          {S.readFollowUp}
        </button>
        <button
          type="button"
          onClick={va.repeatSlowly}
          disabled={busy}
          className={`${button} border border-slate-300 disabled:opacity-60`}
        >
          {S.repeatSlowly}
        </button>
        <button
          type="button"
          onClick={va.book}
          disabled={busy}
          className={`${button} border border-slate-300 disabled:opacity-60`}
        >
          <Icon name="clock" />
          {S.book}
        </button>
      </div>

      <form
        className="mt-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <label className="block text-sm font-medium">
          {S.inputLabel}
          <span className="flex gap-2 mt-2">
            <input
              value={draft}
              onChange={onDraftChange}
              disabled={busy}
              className="min-h-11 flex-1 rounded-lg border border-slate-300 px-3 text-base"
            />
            <button
              type="submit"
              disabled={busy}
              className={`${button} bg-teal-800 text-white disabled:opacity-60`}
            >
              {S.send}
            </button>
          </span>
        </label>
        <p className="text-xs text-slate-600 mt-2">{S.inputHint}</p>
      </form>

      <p className="text-xs text-slate-600 mt-4">{S.disclaimer}</p>
    </section>
  );
}
