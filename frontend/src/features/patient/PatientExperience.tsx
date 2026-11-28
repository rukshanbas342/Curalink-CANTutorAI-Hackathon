import { useEffect, useState } from "react";
import { CuraLinkLogo } from "../../components/CuraLinkLogo";
import { Icon, type IconName } from "../../components/Icon";
import { RoleSwitch } from "../../components/RoleSwitch";
import { button, panel } from "../../components/ui";
import { checkInScript, speechLocale } from "../../data/scripts";
import type { Role } from "../../types";
import { FindCare } from "./FindCare";

export function PatientExperience({
  taken,
  onMedication,
  onCheckIn,
  onRoleChange,
  reviewed,
}: {
  taken: boolean;
  onMedication: () => void;
  onCheckIn: (concern: boolean) => void;
  onRoleChange: (role: Role) => void;
  reviewed: boolean;
}) {
  const [tab, setTab] = useState("My recovery");
  const [language, setLanguage] = useState("English");
  const [slow, setSlow] = useState(true);
  const [step, setStep] = useState(-1);
  const [consent, setConsent] = useState(false);
  const [symptom, setSymptom] = useState("");
  const [answer, setAnswer] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [readStatus, setReadStatus] = useState("");
  const copy = checkInScript;
  const read = (text: string) => {
    if (!("speechSynthesis" in window)) {
      setReadStatus("Read-aloud is unavailable. Please use the transcript below.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLocale(language);
    utterance.rate = slow ? 0.8 : 1;
    utterance.onerror = () =>
      setReadStatus("This voice is unavailable on your device. The transcript is still available.");
    window.speechSynthesis.speak(utterance);
    setReadStatus("Read-aloud requested. Voice availability depends on your device.");
  };
  useEffect(
    () => () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    },
    [],
  );
  const start = () => {
    setTab("Health check-in");
    setStep(-1);
    setSubmitted(false);
    setSymptom("");
    setAnswer("");
  };
  return (
    <div className="min-h-screen bg-[#f0f7f5] text-[#233b35] font-sans overflow-x-hidden">
      <header className="bg-white border-b border-[#e2e8e4]">
        <div className="max-w-5xl mx-auto px-5 md:px-6 py-3 flex flex-wrap gap-x-5 gap-y-3 items-center">
          <button
            aria-label="CuraLink home"
            onClick={() => setTab("My recovery")}
            className="rounded-lg focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <CuraLinkLogo />
          </button>
          <nav
            aria-label="Patient navigation"
            className="ml-auto flex justify-end gap-1 flex-wrap order-3 w-full lg:order-none lg:w-auto"
          >
            {["My recovery", "Doctors", "Appointments", "My medications", "Discharge plan"].map(
              (item, i) => (
                <button
                  key={item}
                  aria-current={tab === item ? "page" : undefined}
                  onClick={() => setTab(item)}
                  className={`${button} !rounded-xl ${tab === item ? "text-teal-900 bg-[#edf8f4] font-semibold" : "text-slate-600 hover:bg-teal-50"}`}
                >
                  {["Home", "Doctors", "Appointments", "Medications", "Care plan"][i]}
                </button>
              ),
            )}
          </nav>
          <div className="ml-auto lg:ml-0">
            <RoleSwitch role="Patient" onChange={onRoleChange} />
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-5 md:p-6">
        <div className="mb-4">
          <h1 className="text-2xl font-semibold tracking-tight">
            Hello, Margaret <span className="text-teal-700">.</span>
          </h1>
        </div>
        {["My recovery", "Doctors", "Appointments"].includes(tab) && (
          <FindCare mode={tab} onNavigate={setTab} />
        )}
        {tab === "My recovery" && (
          <>
            <section className="grid lg:grid-cols-[1.4fr_1fr] gap-4 mb-4">
              <section className={`${panel} p-5`}>
                <div className="flex justify-between items-center">
                  <h2 className="text-lg font-semibold">Your next steps</h2>
                  <span className="text-sm text-teal-800">
                    {Number(taken) + Number(submitted)} of 2 daily tasks
                  </span>
                </div>
                <div className="divide-y divide-slate-100 mt-3">
                  {[
                    {
                      done: taken,
                      title: "Take your morning medicine",
                      detail: taken
                        ? "3 of 3 doses recorded in the demo"
                        : "2 of 3 doses recorded in the demo",
                    },
                    {
                      done: submitted,
                      title: "Complete your recovery check-in",
                      detail: submitted
                        ? "Saved in this session"
                        : "Let us know how you are feeling",
                    },
                    {
                      done: false,
                      title: "Review your discharge plan",
                      detail: "Your next appointment and care instructions",
                    },
                  ].map((item, i) => (
                    <button
                      key={item.title}
                      onClick={() =>
                        i === 0
                          ? setTab("My medications")
                          : i === 1
                            ? setTab("Health check-in")
                            : setTab("Discharge plan")
                      }
                      className="flex items-center gap-3 py-4 text-left w-full min-h-11 focus-visible:ring-2 focus-visible:ring-teal-600"
                    >
                      <span
                        className={`h-7 w-7 shrink-0 rounded-full border flex items-center justify-center ${item.done ? "bg-teal-800 text-white border-teal-800" : "border-slate-300 text-slate-600"}`}
                      >
                        {item.done ? (
                          <Icon name="check" className="!w-4 !h-4" />
                        ) : (
                          <Icon
                            name={i === 0 ? "pill" : i === 1 ? "voice" : "clock"}
                            className="!w-4 !h-4"
                          />
                        )}
                      </span>
                      <span className="flex-1">
                        <span className="block text-base font-medium">{item.title}</span>
                        <span className="block text-sm text-slate-600 mt-1">{item.detail}</span>
                      </span>
                      <Icon name="arrow" className="text-slate-600 !w-4 !h-4" />
                    </button>
                  ))}
                </div>
              </section>
              <div className="rounded-xl bg-[#e4f1e9] border border-[#d2e4d8] p-5 flex flex-col items-start">
                <span className="text-sm font-semibold text-teal-800 flex items-center gap-2">
                  <Icon name="chart" />
                  DAILY HEALTH CHECK
                </span>
                <h2 className="text-2xl font-semibold leading-tight mt-4">How are you feeling?</h2>
                <p className="text-sm leading-6 text-slate-600 mt-2">
                  Keep your care team in the loop. Complete a quick recovery check-in with optional
                  voice guidance.
                </p>
                <button onClick={start} className={`${button} bg-teal-700 text-white mt-5 w-full`}>
                  {submitted ? "Check in again" : "Complete check-in"}
                  <Icon name="arrow" />
                </button>
                <p className="text-sm text-slate-600 mt-3 flex items-center gap-2">
                  <Icon name="voice" className="!w-4 !h-4" />
                  Read-aloud available · 2 minutes
                </p>
              </div>
            </section>
            <section className="grid md:grid-cols-2 gap-4">
              {[
                {
                  icon: "pill" as IconName,
                  title: "My medications",
                  text: `${taken ? 3 : 2} of 3 morning doses recorded. Keep your plan close by.`,
                  target: "My medications",
                },
                {
                  icon: "clock" as IconName,
                  title: "My follow-up",
                  text: "Sample appointment: Day 7 after discharge, 10:30 AM at Maple Health.",
                  target: "Discharge plan",
                },
                {
                  icon: "people" as IconName,
                  title: "My care team",
                  text: reviewed
                    ? "The clinician acknowledged the demo review. This is not medical clearance."
                    : "Your care team can review your check-in in the doctor view of this demo.",
                  target: "Discharge plan",
                },
              ]
                .filter((item) => item.title !== "My medications")
                .map((item) => (
                  <button
                    key={item.title}
                    onClick={() => setTab(item.target)}
                    className={`${panel} p-4 text-left hover:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600 md:col-span-1`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon name={item.icon} className="text-teal-800" />
                      <h2 className="font-semibold text-base">{item.title}</h2>
                      <Icon name="arrow" className="ml-auto !w-4 !h-4" />
                    </div>
                    <p className="text-sm leading-6 text-slate-600 mt-2">{item.text}</p>
                  </button>
                ))}
            </section>
          </>
        )}
        {tab === "My medications" && (
          <section className={`${panel} p-6 md:p-8`}>
            <h2 className="text-2xl font-semibold">Your morning medicines</h2>
            <p className="text-base text-slate-600 mt-3 mb-6">
              Fictional plan only. Always follow your signed prescription and pharmacist’s
              instructions.
            </p>
            {[
              {
                name: "Furosemide",
                dose: "20 mg · Once each morning",
                time: "8:00 AM",
                done: taken,
              },
              { name: "Ramipril", dose: "5 mg · Once daily", time: "9:00 AM", done: true },
              { name: "Bisoprolol", dose: "2.5 mg · Once daily", time: "9:00 AM", done: true },
            ].map((med, i) => (
              <div
                key={med.name}
                className="border-t border-slate-100 py-6 flex flex-wrap justify-between items-center gap-4"
              >
                <div>
                  <h3 className="text-lg font-semibold">{med.name}</h3>
                  <p className="text-base text-slate-600 mt-1">{med.dose}</p>
                  <p className="text-sm text-slate-600 mt-1">
                    {med.time} · {med.done ? "Recorded as taken" : "Not recorded today"}
                  </p>
                </div>
                {i === 0 ? (
                  <button
                    aria-pressed={taken}
                    onClick={onMedication}
                    className={`${button} ${taken ? "border border-teal-700 text-teal-800" : "bg-teal-800 text-white"}`}
                  >
                    <Icon name={taken ? "check" : "plus"} />
                    {taken ? "Taken · Undo" : "Mark as taken"}
                  </button>
                ) : (
                  <span className="text-sm text-teal-800 flex gap-2">
                    <Icon name="check" />
                    Taken · sample log
                  </span>
                )}
              </div>
            ))}
            <p className="text-base p-4 bg-amber-50 text-amber-950 rounded-lg mt-4">
              Missed a dose or unsure? Ask your pharmacist or care team. Do not double your dose
              based on this demo.
            </p>
          </section>
        )}
        {tab === "Discharge plan" && (
          <div className="grid md:grid-cols-[1.5fr_1fr] gap-6">
            <section className={`${panel} p-6 md:p-8`}>
              <span className="text-sm text-teal-800 font-semibold">YOUR TAKE-HOME PLAN</span>
              <h2 className="text-2xl font-semibold mt-3">Recovering from heart failure</h2>
              <p className="text-base text-slate-600 leading-7 mt-3">
                This fictional summary shows how CuraLink could make a clinician-approved discharge
                plan easier to follow. It is not personal medical advice.
              </p>
              {[
                [
                  "1",
                  "Follow your medication plan",
                  "Take medicines exactly as prescribed. Ask your pharmacist if instructions are unclear.",
                ],
                [
                  "2",
                  "Notice changes early",
                  "New or worsening symptoms need assessment. Contact your actual care provider; this prototype cannot arrange care.",
                ],
                [
                  "3",
                  "Keep your follow-up appointment",
                  "Sample: Day 7 after discharge, 10:30 AM · Maple Health. No actual appointment is booked.",
                ],
              ].map(([n, title, text]) => (
                <div key={n} className="flex gap-4 border-t border-slate-100 pt-5 mt-5">
                  <span className="w-8 h-8 shrink-0 rounded-full bg-teal-50 text-teal-800 flex items-center justify-center">
                    {n}
                  </span>
                  <div>
                    <h3 className="font-semibold text-lg">{title}</h3>
                    <p className="text-base text-slate-600 leading-7 mt-2">{text}</p>
                  </div>
                </div>
              ))}
            </section>
            <aside className={`${panel} p-6 h-fit`}>
              <Icon name="people" className="text-teal-800" />
              <h2 className="text-xl font-semibold mt-4">You’re not doing this alone</h2>
              <p className="text-base text-slate-600 leading-7 mt-3">
                Dr. Sarah Chen · Demo care team
                <br />
                Maple Health transitional care
              </p>
              <p className="text-sm text-slate-600 mt-4 leading-6">
                Use the contact details on your real discharge paperwork for help. For sudden or
                severe breathing difficulty, call 911.
              </p>
              <button onClick={start} className={`${button} bg-teal-800 text-white mt-5 w-full`}>
                Try a Health check-in
              </button>
            </aside>
          </div>
        )}
        {tab === "Health check-in" && (
          <div className="grid lg:grid-cols-[.8fr_1.2fr] gap-6">
            <section className={`${panel} p-6`}>
              <Icon name="voice" className="text-teal-800 !w-8 !h-8" />
              <h2 className="text-2xl font-semibold mt-4">Let’s take it one step at a time.</h2>
              <p className="text-base text-slate-600 leading-7 mt-3">
                Listen or read, then choose your answer. No microphone, real call, or recording is
                used. The interface stays in English; the voice script and transcript can change
                language.
              </p>
              <label className="block text-base mt-5">
                Script language
                <select
                  value={language}
                  onChange={(e) => {
                    setLanguage(e.target.value);
                    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                  }}
                  className="block min-h-12 w-full mt-2 px-3 border border-slate-300 rounded-lg"
                >
                  {Object.keys(copy).map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-3 min-h-12 mt-3 text-base">
                <input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} />
                Slower read-aloud
              </label>
              <p role="status" className="text-sm text-slate-600 leading-6 mt-2">
                {readStatus || "Read-aloud uses your device’s available voices."}
              </p>
            </section>
            <section className={`${panel} p-6 md:p-8`}>
              <div className="flex justify-between items-center gap-3">
                <h2 className="text-lg font-semibold">Your daily check-in</h2>
                <span className="text-sm text-teal-800">
                  {step < 0 ? "Ready when you are" : `Step ${Math.min(step + 1, 4)} of 4`}
                </span>
              </div>
              {step < 0 ? (
                <div className="mt-8">
                  <p className="text-lg leading-8">
                    Before we start, may CuraLink use your answers for this fictional recovery
                    check-in?
                  </p>
                  <label className="flex gap-3 items-start mt-6 text-base leading-7">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-2"
                    />
                    I understand this is a demo and agree to continue. My answers will be visible in
                    the doctor view in this session.
                  </label>
                  <button
                    disabled={!consent}
                    onClick={() => setStep(0)}
                    className={`${button} bg-teal-800 text-white mt-6 disabled:bg-slate-200 disabled:text-slate-600`}
                  >
                    Begin check-in
                    <Icon name="arrow" />
                  </button>
                </div>
              ) : (
                <>
                  <div aria-live="polite" className="rounded-xl bg-[#edf5f0] p-5 mt-6">
                    <p className="text-sm font-semibold text-teal-800 mb-3">
                      CURALINK · {language}
                    </p>
                    <p
                      lang={language === "French" ? "fr" : language === "Hindi" ? "hi" : "en"}
                      className="text-xl leading-9"
                    >
                      {copy[language][step]}
                    </p>
                  </div>
                  <div className="flex gap-3 flex-wrap mt-4">
                    <button
                      onClick={() => read(copy[language][step])}
                      className={`${button} border border-slate-300`}
                    >
                      <Icon name="voice" />
                      Listen / repeat
                    </button>
                    <button
                      onClick={() => {
                        if ("speechSynthesis" in window) window.speechSynthesis.cancel();
                        setReadStatus("Read-aloud stopped.");
                      }}
                      className={`${button} border border-slate-300`}
                    >
                      Stop audio
                    </button>
                  </div>
                  {step === 0 && (
                    <button
                      onClick={() => setStep(1)}
                      className={`${button} bg-teal-800 text-white mt-6`}
                    >
                      I’m ready
                      <Icon name="arrow" />
                    </button>
                  )}
                  {step === 1 && (
                    <div className="mt-6 space-y-3">
                      {["Yes, I took it", "I missed it / I’m not sure"].map((value) => (
                        <button
                          key={value}
                          onClick={() => {
                            setAnswer(value);
                            if (value === "Yes, I took it" && !taken) onMedication();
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
                        My breathing feels
                        <select
                          value={symptom}
                          onChange={(e) => setSymptom(e.target.value)}
                          className="min-h-12 w-full mt-2 px-3 border border-slate-300 rounded-lg"
                        >
                          <option value="">Choose an answer</option>
                          <option value="same">The same or better</option>
                          <option value="worse">More breathless than usual</option>
                        </select>
                      </label>
                      <p className="text-sm text-slate-600 leading-6 mt-4">
                        If symptoms are severe or sudden, call 911 now. Do not wait for this app.
                      </p>
                      <button
                        disabled={!symptom}
                        onClick={() => {
                          onCheckIn(symptom === "worse");
                          setSubmitted(true);
                          setStep(3);
                        }}
                        className={`${button} bg-teal-800 text-white w-full mt-5 disabled:bg-slate-200 disabled:text-slate-600`}
                      >
                        Save demo check-in
                        <Icon name="check" />
                      </button>
                    </div>
                  )}
                  {step === 3 && (
                    <div role="status" className="mt-5">
                      <p
                        className={`text-base leading-7 rounded-lg p-4 ${symptom === "worse" ? "bg-orange-50 text-orange-950" : "bg-teal-50 text-teal-900"}`}
                      >
                        {symptom === "worse"
                          ? "Your increased breathlessness is flagged in the demo doctor view. No actual clinician has been contacted. Please contact your real care provider promptly for new or worsening symptoms."
                          : "Your check-in is complete and visible in the demo doctor view. Continue to follow your signed discharge plan."}
                      </p>
                      <p className="text-sm text-slate-600 mt-4">Medication response: {answer}</p>
                      <button
                        onClick={() => setTab("My recovery")}
                        className={`${button} bg-teal-800 text-white mt-5`}
                      >
                        Back to my recovery
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
