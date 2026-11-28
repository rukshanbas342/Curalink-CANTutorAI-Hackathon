// Accessible medical document reader.
//
// Shows the whole document as a transcript, highlights the section (and, where the browser
// reports word boundaries, the word) being read, and keeps playback controls within reach
// (sticky at the bottom on narrow screens). Speech, translation and loading live outside:
// this component only renders what it is given and reports what the patient does.
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { panel } from "../ui";
import { PlaybackControls, type PlaybackControlLabels } from "./PlaybackControls";

export type ReaderSection = { id: string; heading: string; body: string };

export type DocumentReaderLabels = {
  sections: string;
  /** e.g. "Section {n} of {total}", already filled in by the caller via sectionOf(). */
  sectionOf: (n: number, total: number) => string;
  nowReading: string;
  playback: PlaybackControlLabels;
};

export function DocumentReader({
  title,
  meta,
  language,
  uiLanguage,
  sections,
  currentIndex,
  onSelectSection,
  playbackState,
  slow,
  word,
  onPlay,
  onPause,
  onResume,
  onRepeat,
  onToggleSlow,
  onStop,
  languageControl,
  status,
  notices = [],
  loading = false,
  labels,
}: {
  title: string;
  meta?: ReactNode;
  /** Language code of the content, for correct screen-reader pronunciation. */
  language: string;
  /** Interface language code, for labels shown inside the document. */
  uiLanguage: string;
  sections: ReaderSection[];
  currentIndex: number;
  onSelectSection: (index: number) => void;
  playbackState: "idle" | "playing" | "paused";
  slow: boolean;
  /** Character range of the word being read inside sections[currentIndex].body. */
  word?: { start: number; end: number } | null;
  onPlay: () => void;
  onPause: () => void;
  onResume: () => void;
  onRepeat: () => void;
  onToggleSlow: () => void;
  onStop: () => void;
  /** Slot for the document-language selector. */
  languageControl?: ReactNode;
  /** Screen-reader announcement of playback changes. */
  status: string;
  /** Visible notices, e.g. "no Punjabi voice on this device". */
  notices?: string[];
  loading?: boolean;
  labels: DocumentReaderLabels;
}) {
  const headingRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  // Keep the section being read on screen.
  useEffect(() => {
    if (playbackState === "playing")
      sectionRefs.current[currentIndex]?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [currentIndex, playbackState]);

  const onHeadingKey = (e: KeyboardEvent, i: number) => {
    const next =
      e.key === "ArrowDown"
        ? i + 1
        : e.key === "ArrowUp"
          ? i - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? sections.length - 1
              : -1;
    if (next < 0 || next >= sections.length) return;
    e.preventDefault();
    headingRefs.current[next]?.focus();
  };

  const current = sections[currentIndex];

  return (
    <article className={`${panel} overflow-hidden`} aria-busy={loading}>
      <header className="p-5 md:p-6 border-b border-slate-100 flex flex-wrap gap-4 items-start justify-between">
        <div className="min-w-0">
          <h2 lang={language} className="text-2xl font-semibold break-words">
            {title}
          </h2>
          {meta && <div className="text-sm text-slate-600 mt-1">{meta}</div>}
        </div>
        {languageControl}
      </header>

      {notices.length > 0 && (
        <div className="px-5 md:px-6 pt-4 space-y-2">
          {notices.map((n) => (
            <p key={n} className="text-sm rounded-lg bg-amber-50 text-amber-950 p-3">
              {n}
            </p>
          ))}
        </div>
      )}

      <div className="p-5 md:p-6 grid gap-6 lg:grid-cols-[14rem_1fr]">
        <nav aria-label={labels.sections} className="hidden lg:block">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
            {labels.sections}
          </h3>
          <ol className="space-y-1">
            {sections.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-current={i === currentIndex ? "true" : undefined}
                  onClick={() => onSelectSection(i)}
                  lang={language}
                  className={`w-full text-left rounded-lg px-3 py-2 min-h-11 text-sm ${i === currentIndex ? "bg-teal-50 text-teal-900 font-semibold" : "text-slate-700 hover:bg-slate-50"}`}
                >
                  {s.heading}
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div lang={language} className="space-y-3 min-w-0">
          {sections.map((s, i) => {
            const active = i === currentIndex;
            const highlight =
              active && playbackState !== "idle" && word && word.end <= s.body.length;
            return (
              <section
                key={s.id}
                ref={(el) => {
                  sectionRefs.current[i] = el;
                }}
                aria-labelledby={`reader-${s.id}`}
                className={`rounded-xl border p-4 md:p-5 transition-colors ${active ? "border-teal-600 bg-[#f3faf8]" : "border-slate-100"}`}
              >
                <div className="flex flex-wrap items-center gap-2 justify-between">
                  <h3 id={`reader-${s.id}`} className="text-lg font-semibold min-w-0">
                    <button
                      type="button"
                      ref={(el) => {
                        headingRefs.current[i] = el;
                      }}
                      onClick={() => onSelectSection(i)}
                      onKeyDown={(e) => onHeadingKey(e, i)}
                      aria-current={active ? "true" : undefined}
                      className="text-left rounded-md min-h-11 break-words hover:text-teal-800"
                    >
                      {s.heading}
                    </button>
                  </h3>
                  <span className="text-xs text-slate-500 shrink-0" lang={uiLanguage}>
                    {labels.sectionOf(i + 1, sections.length)}
                  </span>
                </div>
                {active && playbackState === "playing" && (
                  <p lang={uiLanguage} className="text-xs font-semibold text-teal-800 mt-1">
                    {labels.nowReading}
                  </p>
                )}
                <p className="text-base leading-8 text-slate-800 mt-2 break-words">
                  {highlight ? (
                    <>
                      {s.body.slice(0, word.start)}
                      <mark className="bg-amber-200 text-slate-900 rounded px-0.5">
                        {s.body.slice(word.start, word.end)}
                      </mark>
                      {s.body.slice(word.end)}
                    </>
                  ) : (
                    s.body
                  )}
                </p>
              </section>
            );
          })}
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-slate-100 bg-white/95 backdrop-blur p-4 md:px-6">
        <p className="text-sm text-slate-600 mb-3 truncate" lang={language}>
          <span className="font-semibold text-slate-800">{current?.heading}</span>
          {current && (
            <span lang={uiLanguage}> · {labels.sectionOf(currentIndex + 1, sections.length)}</span>
          )}
        </p>
        <PlaybackControls
          state={playbackState}
          slow={slow}
          labels={labels.playback}
          onPlay={onPlay}
          onPause={onPause}
          onResume={onResume}
          onRepeat={onRepeat}
          onToggleSlow={onToggleSlow}
          onStop={onStop}
          onPrevious={() => onSelectSection(currentIndex - 1)}
          onNext={() => onSelectSection(currentIndex + 1)}
          canPrevious={currentIndex > 0}
          canNext={currentIndex < sections.length - 1}
          disabled={loading || !sections.length}
        />
        <p role="status" aria-live="polite" className="sr-only">
          {status}
        </p>
      </div>
    </article>
  );
}
