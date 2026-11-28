// Medical documents: list → accessible reader with read-aloud in the chosen language.
// Wires the document service and speech playback to the presentational DocumentReader.
import { useEffect, useRef, useState } from "react";
import { DocumentReader } from "../../components/accessibility/DocumentReader";
import { LanguageSelector } from "../../components/accessibility/LanguageSelector";
import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";
import { findSpokenLanguage } from "../../i18n/languages";
import type { DocumentService, DocumentSummary, LoadedDocument } from "../../lib/documentService";
import { useSpeechPlayback } from "../../lib/speech/useSpeechPlayback";
import { readerLabels } from "./labels";
import type { DocumentRequest } from "./navigation";

const SLOW_RATE = 0.75;

export function DocumentsPage({
  service,
  request,
  onRequest,
}: {
  service: DocumentService;
  /** Which document is open (null = the list). Owned by the shell so Voice OS can open documents. */
  request: DocumentRequest | null;
  onRequest: (request: DocumentRequest | null) => void;
}) {
  const { t, language: uiLanguage, locale, nameOf } = useI18n();
  const [list, setList] = useState<DocumentSummary[]>([]);
  const [doc, setDoc] = useState<LoadedDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState("");
  const playback = useSpeechPlayback({ onFinished: () => setStatus(t("reader.finished")) });
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    service.list(uiLanguage).then(setList, () => setList([]));
  }, [service, uiLanguage]);

  // Load the requested document whenever the request changes.
  useEffect(() => {
    if (!request) {
      playback.stop();
      setDoc(null);
      return;
    }
    let cancelled = false;
    playback.stop();
    setLoading(true);
    setFailed(false);
    service.load(request.id, request.language).then(
      (loaded) => {
        if (cancelled) return;
        const sameDoc = doc?.id === loaded.id;
        const sectionIndex = request.section
          ? Math.max(
              0,
              loaded.content.sections.findIndex((s) => s.id === request.section),
            )
          : sameDoc
            ? Math.min(index, loaded.content.sections.length - 1)
            : 0;
        setDoc(loaded);
        setIndex(sectionIndex);
        setLoading(false);
        if (!sameDoc) backRef.current?.focus();
        if (request.autoplay) startReading(loaded, sectionIndex, !request.onlySection);
      },
      () => {
        if (cancelled) return;
        setLoading(false);
        setFailed(true);
      },
    );
    return () => {
      cancelled = true;
    };
    // Re-run only when a new request arrives, not when local reader state changes.
  }, [request?.id, request?.language, request?.nonce]);

  // Follow the speech engine as it moves through sections.
  useEffect(() => {
    if (playback.state !== "idle") setIndex(playback.index);
  }, [playback.index, playback.state]);

  const speechLocale = (code: string) => findSpokenLanguage(code)?.speechLocale ?? locale;
  const segments = (d: LoadedDocument) => d.content.sections.map((s) => `${s.heading}. ${s.body}`);

  function startReading(d: LoadedDocument, from: number, continuous = true) {
    playback.play(segments(d), { locale: speechLocale(d.language), start: from, continuous });
    setStatus(t("reader.nowReading", { section: d.content.sections[from]?.heading ?? "" }));
  }

  if (!request) {
    return (
      <section>
        <div className="mb-5">
          <h2 className="text-2xl font-semibold">{t("docs.title")}</h2>
          <p className="text-base text-slate-600 mt-2">{t("docs.intro")}</p>
        </div>
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((d) => (
            <li key={d.id} className={`${panel} p-5 flex flex-col`}>
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                  <Icon name={d.kind === "medication" ? "pill" : "document"} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold break-words">{d.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    {t("docs.issued", {
                      date: new Date(d.issued + "T12:00:00").toLocaleDateString(locale, {
                        dateStyle: "long",
                      }),
                    })}{" "}
                    · {d.clinician}
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-3 flex flex-wrap gap-x-2 gap-y-1">
                {d.availableLanguages.map((code) => (
                  <span
                    key={code}
                    lang={code}
                    className="rounded bg-slate-100 px-1.5 py-0.5 text-xs"
                  >
                    {findSpokenLanguage(code)?.nativeName ?? code}
                  </span>
                ))}
              </p>
              <button
                onClick={() =>
                  onRequest({
                    id: d.id,
                    language: d.availableLanguages.includes(uiLanguage) ? uiLanguage : "en",
                    nonce: Date.now(),
                  })
                }
                className={`${button} bg-teal-700 text-white mt-4 self-start`}
              >
                {t("docs.open")}
                <Icon name="arrow" className="!w-4 !h-4" />
              </button>
            </li>
          ))}
        </ul>
        <p className="text-sm text-slate-600 mt-5">{t("docs.disclaimer")}</p>
      </section>
    );
  }

  const sections = doc?.content.sections ?? [];
  const current = sections[index];
  const voiceLocale = doc ? speechLocale(doc.language) : locale;
  const notices = [
    !playback.supported && t("reader.unsupported"),
    playback.supported &&
      doc &&
      !playback.hasVoice(voiceLocale) &&
      t("reader.noVoice", { language: nameOf(doc.language) }),
    doc?.fellBack && t("reader.translationMissing"),
    playback.error && t("checkin.voiceUnavailable"),
  ].filter((n): n is string => !!n);
  // Highlight offsets: each spoken segment is "heading. body".
  const offset = current ? current.heading.length + 2 : 0;
  const word =
    playback.word && playback.word.start >= offset
      ? { start: playback.word.start - offset, end: playback.word.end - offset }
      : null;

  return (
    <section className="space-y-4">
      <button
        ref={backRef}
        onClick={() => onRequest(null)}
        className={`${button} text-teal-800 !px-2`}
      >
        <Icon name="arrow" className="rotate-180 rtl:rotate-0" />
        {t("docs.back")}
      </button>
      {failed ? (
        <p role="alert" className={`${panel} p-5 text-red-800`}>
          {t("docs.loadError")}
        </p>
      ) : (
        <DocumentReader
          title={doc?.content.title ?? t("reader.loading")}
          meta={
            doc && (
              <>
                {doc.clinician} ·{" "}
                {new Date(doc.issued + "T12:00:00").toLocaleDateString(locale, {
                  dateStyle: "long",
                })}
                {doc.language !== "en" && !doc.fellBack && (
                  <span className="block mt-1 text-xs">{t("reader.translated")}</span>
                )}
              </>
            )
          }
          language={doc?.language ?? uiLanguage}
          uiLanguage={uiLanguage}
          sections={sections}
          currentIndex={index}
          onSelectSection={(i) => {
            if (!doc || i < 0 || i >= sections.length) return;
            setIndex(i);
            if (playback.state === "playing") startReading(doc, i);
            else if (playback.state === "paused") playback.stop();
          }}
          playbackState={playback.state}
          slow={playback.rate < 1}
          word={word}
          onPlay={() => doc && startReading(doc, index)}
          onPause={() => {
            playback.pause();
            setStatus(t("reader.paused"));
          }}
          onResume={() => {
            playback.resume();
            setStatus(t("reader.nowReading", { section: current?.heading ?? "" }));
          }}
          onRepeat={() => {
            if (!doc) return;
            if (playback.state === "idle") startReading(doc, index);
            else playback.repeat();
            setStatus(t("reader.nowReading", { section: current?.heading ?? "" }));
          }}
          onToggleSlow={() => {
            const next = playback.rate < 1 ? 1 : SLOW_RATE;
            playback.setRate(next);
            setStatus(t("reader.speed", { rate: next }));
          }}
          onStop={() => {
            playback.stop();
            setStatus(t("reader.stopped"));
          }}
          languageControl={
            doc && (
              <LanguageSelector
                id="document-language"
                label={t("reader.language")}
                value={doc.fellBack ? request.language : doc.language}
                options={doc.availableLanguages.map((code) => ({
                  code,
                  nativeName: findSpokenLanguage(code)?.nativeName ?? code,
                  localizedName: nameOf(code),
                }))}
                onChange={(code) =>
                  onRequest({
                    ...request,
                    language: code,
                    section: undefined,
                    autoplay: false,
                    nonce: Date.now(),
                  })
                }
              />
            )
          }
          status={status}
          notices={notices}
          loading={loading}
          labels={readerLabels(t, current?.heading ?? "")}
        />
      )}
    </section>
  );
}
