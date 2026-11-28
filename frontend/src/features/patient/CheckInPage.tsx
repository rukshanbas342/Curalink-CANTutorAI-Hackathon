// Daily health check-in (moved from PatientExperience). The script now follows the patient's
// interface language; read-aloud uses the shared speech playback hook.
import { useState } from "react";
import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";
import { useSpeechPlayback } from "../../lib/speech/useSpeechPlayback";

export function CheckInPage({
  taken,
  onMedication,
  onCheckIn,
  onSubmitted,
  onBack,
}: {
  taken: boolean;
  onMedication: () => void;
  onCheckIn: (concern: boolean) => void;
  onSubmitted: () => void;
  onBack: () => void;
}) {
  const { t, locale, language, nameOf } = useI18n();
  const playback = useSpeechPlayback();
  const [slow, setSlow] = useState(true);
  const [step, setStep] = useState(-1);
  const [consent, setConsent] = useState(false);
  const [symptom, setSymptom] = useState("");
  const [answer, setAnswer] = useState("");
  const [readStatus, setReadStatus] = useState("");
  const script = [
    t("checkin.script1"),
    t("checkin.script2"),
    t("checkin.script3"),
    t("checkin.script4"),
  ];

  const read = (text: string) => {
    if (!playback.supported) return setReadStatus(t("checkin.readUnavailable"));
    playback.setRate(slow ? 0.8 : 1);
    playback.play([text], { locale });
    setReadStatus(
      playback.hasVoice(locale) ? t("checkin.readRequested") : t("checkin.voiceUnavailable"),
    );
  };

  return (
    <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-6">
      <section className={`${panel} p-6`}>
        <Icon name="voice" className="text-teal-800 !w-8 !h-8" />
        <h2 className="text-2xl font-semibold mt-4">{t("checkin.title")}</h2>
        <p className="text-base text-slate-600 leading-7 mt-3">{t("checkin.intro")}</p>
        <label className="flex items-center gap-3 min-h-12 mt-4 text-base">
          <input
            type="checkbox"
            checked={slow}
            onChange={(e) => setSlow(e.target.checked)}
            className="h-5 w-5 accent-teal-700"
          />
          {t("checkin.slower")}
        </label>
        <p role="status" className="text-sm text-slate-600 leading-6 mt-2">
          {readStatus || t("checkin.readDefault")}
        </p>
      </section>
      <section className={`${panel} p-6 md:p-8`}>
        <div className="flex justify-between items-center gap-3 flex-wrap">
          <h2 className="text-lg font-semibold">{t("checkin.daily")}</h2>
          <span className="text-sm text-teal-800">
            {step < 0 ? t("checkin.ready") : t("checkin.step", { n: Math.min(step + 1, 4) })}
          </span>
        </div>
        {step < 0 ? (
          <div className="mt-8">
            <p className="text-lg leading-8">{t("checkin.consentQuestion")}</p>
            <label className="flex gap-3 items-start mt-6 text-base leading-7">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1.5 h-5 w-5 shrink-0 accent-teal-700"
              />
              {t("checkin.consent")}
            </label>
            <button
              disabled={!consent}
              onClick={() => setStep(0)}
              className={`${button} bg-teal-800 text-white mt-6 disabled:bg-slate-200 disabled:text-slate-600`}
            >
              {t("checkin.begin")}
              <Icon name="arrow" />
            </button>
          </div>
        ) : (
          <>
            <div aria-live="polite" className="rounded-xl bg-[#edf5f0] p-5 mt-6">
              <p className="text-sm font-semibold text-teal-800 mb-3">
                CURALINK · {nameOf(language)}
              </p>
              <p className="text-xl leading-9">{script[step]}</p>
            </div>
            <div className="flex gap-3 flex-wrap mt-4">
              <button
                onClick={() => read(script[step])}
                className={`${button} border border-slate-300`}
              >
                <Icon name="volume" />
                {t("checkin.listen")}
              </button>
              <button
                onClick={() => {
                  playback.stop();
                  setReadStatus(t("checkin.stopped"));
                }}
                className={`${button} border border-slate-300`}
              >
                <Icon name="stop" />
                {t("checkin.stop")}
              </button>
            </div>
            {step === 0 && (
              <button
                onClick={() => setStep(1)}
                className={`${button} bg-teal-800 text-white mt-6`}
              >
                {t("checkin.imReady")}
                <Icon name="arrow" />
              </button>
            )}
            {step === 1 && (
              <div className="mt-6 space-y-3">
                {[t("checkin.took"), t("checkin.missed")].map((value, i) => (
                  <button
                    key={value}
                    onClick={() => {
                      setAnswer(value);
                      if (i === 0 && !taken) onMedication();
                      setStep(2);
                    }}
                    className={`${button} w-full border border-teal-700 text-teal-900`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            )}
            {step === 2 && (
              <div className="mt-6">
                <label className="text-base">
                  {t("checkin.breathing")}
                  <select
                    value={symptom}
                    onChange={(e) => setSymptom(e.target.value)}
                    className="min-h-12 w-full mt-2 px-3 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">{t("checkin.choose")}</option>
                    <option value="same">{t("checkin.same")}</option>
                    <option value="worse">{t("checkin.worse")}</option>
                  </select>
                </label>
                <p className="text-sm text-slate-600 leading-6 mt-4">{t("checkin.emergency")}</p>
                <button
                  disabled={!symptom}
                  onClick={() => {
                    onCheckIn(symptom === "worse");
                    onSubmitted();
                    setStep(3);
                  }}
                  className={`${button} bg-teal-800 text-white w-full mt-5 disabled:bg-slate-200 disabled:text-slate-600`}
                >
                  {t("checkin.save")}
                  <Icon name="check" />
                </button>
              </div>
            )}
            {step === 3 && (
              <div role="status" className="mt-5">
                <p
                  className={`text-base leading-7 rounded-lg p-4 ${symptom === "worse" ? "bg-orange-50 text-orange-950" : "bg-teal-50 text-teal-900"}`}
                >
                  {symptom === "worse" ? t("checkin.flagged") : t("checkin.complete")}
                </p>
                <p className="text-sm text-slate-600 mt-4">
                  {t("checkin.medResponse", { answer })}
                </p>
                <button onClick={onBack} className={`${button} bg-teal-800 text-white mt-5`}>
                  {t("checkin.back")}
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
