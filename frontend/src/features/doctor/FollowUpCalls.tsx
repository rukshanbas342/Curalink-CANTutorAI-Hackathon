import { Icon } from "../../components/Icon";
import { Badge, button, panel } from "../../components/ui";
import { callScript, speechLocale } from "../../data/scripts";
import type { Patient } from "../../types";

export function FollowUpCalls({
  patients,
  language,
  setLanguage,
  speech,
  setSpeech,
  callStep,
  setCallStep,
  callPatient,
  setCallPatient,
  logs,
  setLogs,
  setNotice,
}: {
  patients: Patient[];
  language: string;
  setLanguage: (l: string) => void;
  speech: boolean;
  setSpeech: (s: boolean) => void;
  callStep: number;
  setCallStep: (n: number) => void;
  callPatient: string;
  setCallPatient: (p: string) => void;
  logs: string[];
  setLogs: (update: (l: string[]) => string[]) => void;
  setNotice: (n: string) => void;
}) {
  const lines = callScript;
  const advanceCall = () => {
    const next = callStep + 1;
    setCallStep(next);
    if (speech && next < 3 && "speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(lines[language][next]);
      utterance.lang = speechLocale(language);
      window.speechSynthesis.speak(utterance);
    }
    if (next === 3) {
      setLogs((l) => [
        `${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · ${callPatient} · Check-in completed; clinical review requested`,
        ...l,
      ]);
      setNotice("Simulated check-in saved to this session.");
    }
  };
  return (
    <div className="grid md:grid-cols-[1fr_1.2fr] gap-6">
      <section className={`${panel} p-6`}>
        <span className="text-xs font-semibold text-teal-800">AUTOMATED FOLLOW-UP</span>
        <h2 className="text-2xl font-semibold mt-3">
          A helpful call.
          <br />
          Part of your care plan.
        </h2>
        <p className="text-sm text-slate-600 leading-6 mt-4">
          An outbound, consent-led voice workflow translates clinician-approved instructions,
          confirms understanding, and routes concerning symptoms to a human.
        </p>
        <label className="block text-sm mt-6">
          Patient
          <select
            value={callPatient}
            onChange={(e) => {
              setCallPatient(e.target.value);
              setCallStep(-1);
            }}
            className="block w-full border border-slate-200 rounded-lg px-3 min-h-11 mt-2"
          >
            {patients.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm mt-4">
          Conversation language
          <select
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setCallStep(-1);
            }}
            className="block w-full border border-slate-200 rounded-lg px-3 min-h-11 mt-2"
          >
            {Object.keys(lines).map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-3 min-h-11 text-sm mt-3">
          <input type="checkbox" checked={speech} onChange={(e) => setSpeech(e.target.checked)} />
          Read aloud with this device’s voice
        </label>
        <p className="text-xs text-slate-600 leading-5">
          Simulation only. No real phone call or recording. Voice availability depends on your
          browser. Medication script is fictional and does not change with patient selection.
        </p>
        <button
          onClick={() => {
            setCallStep(0);
          }}
          disabled={callStep >= 0 && callStep < 3}
          className={`${button} bg-teal-800 text-white w-full mt-5 disabled:opacity-60`}
        >
          <Icon name="phone" />
          {callStep === 3 ? "Start another demo" : "Start simulated check-in"}
        </button>
      </section>
      <section className={`${panel} p-6`}>
        <div className="flex justify-between items-center">
          <h2 className="font-semibold">Live conversation</h2>
          <Badge risk={callStep >= 0 && callStep < 3 ? "In progress" : "Ready"} />
        </div>
        <div aria-live="polite" className="space-y-4 my-6">
          {callStep < 0 ? (
            <div className="py-16 text-center text-slate-600">
              <Icon name="voice" className="!w-12 !h-12 mx-auto mb-4 text-teal-700" />
              <p className="text-sm">Your patient’s next step starts with a conversation.</p>
            </div>
          ) : (
            lines[language].slice(0, Math.min(callStep + 1, 3)).map((line, i) => (
              <div key={line}>
                <div className="rounded-xl bg-[#edf5f0] p-4">
                  <p className="text-xs font-semibold text-teal-800 mb-2">
                    CURALINK ·{" "}
                    {["CONSENT & IDENTITY", "MEDICATION TEACH-BACK", "SYMPTOM TRIAGE"][i]}
                  </p>
                  <p className="text-base leading-7">
                    {line.replace("Margaret", callPatient.split(" ")[0])}
                  </p>
                </div>
                {i < callStep && (
                  <p className="text-sm p-3 ml-8 text-slate-600 bg-slate-50 rounded-lg mt-2">
                    Patient (scripted):{" "}
                    {i === 0
                      ? "Yes, I consent to this check-in."
                      : "I missed my dose, and I feel more breathless today."}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
        {callStep >= 0 && callStep < 3 && (
          <button onClick={advanceCall} className={`${button} bg-teal-800 text-white w-full`}>
            {
              [
                "Simulate consent & continue",
                "Simulate missed dose + breathlessness",
                "Complete & flag for clinician",
              ][callStep]
            }
            <Icon name="arrow" />
          </button>
        )}
        {callStep === 3 && (
          <div className="bg-orange-50 text-orange-900 p-4 rounded-lg text-sm">
            Check-in complete. Symptom escalation queued for clinical review in this demo. No real
            clinician has been notified.
          </div>
        )}
        <div className="border-t border-slate-100 mt-6 pt-4 text-xs text-slate-600 space-y-3">
          {logs.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      </section>
    </div>
  );
}
