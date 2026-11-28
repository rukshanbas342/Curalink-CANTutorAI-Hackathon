// Doctor view shell: sidebar, header and switching between views.
// To add a page: create a component in this folder, add it to `nav`, and render it below.
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { CuraLinkLogo } from "../../components/CuraLinkLogo";
import { Icon, type IconName } from "../../components/Icon";
import { AccountMenu } from "../../components/auth/AccountMenu";
import { RoleSwitch } from "../../components/RoleSwitch";
import { button } from "../../components/ui";
import { initialPatients } from "../../data/patients";
import { callScript } from "../../data/scripts";
import type { Patient, Role } from "../../types";
import { AppointmentRequests } from "./AppointmentRequests";
import { FollowUpCalls } from "./FollowUpCalls";
import { ImpactView } from "./ImpactView";
import { ImplementationView } from "./ImplementationView";
import { MedicationsView } from "./MedicationsView";
import { NewDischargeModal } from "./NewDischargeModal";
import { PatientModal } from "./PatientModal";
import { PatientsPanel } from "./PatientsPanel";
import { TrendsPanel } from "./TrendsPanel";

const nav: { label: string; icon: IconName }[] = [
  { label: "Overview", icon: "grid" },
  { label: "Patients", icon: "people" },
  { label: "Medications", icon: "pill" },
  { label: "Impact & insights", icon: "chart" },
];

export function DoctorWorkspace({
  patients,
  setPatients,
  logs,
  setLogs,
  taken,
  recordMedication,
  resolved,
  setResolved,
  onRoleChange,
  account,
}: {
  patients: Patient[];
  setPatients: Dispatch<SetStateAction<Patient[]>>;
  logs: string[];
  setLogs: Dispatch<SetStateAction<string[]>>;
  taken: boolean;
  recordMedication: () => void;
  resolved: boolean;
  setResolved: (r: boolean) => void;
  onRoleChange: (role: Role) => void;
  /** Signed-in clinician; replaces the demo role switch. */
  account?: { name: string; onSignOut: () => Promise<void> };
}) {
  const [view, setView] = useState("Overview");
  const [query, setQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("All patients");
  const [selected, setSelected] = useState<Patient | null>(null);
  const [add, setAdd] = useState(false);
  const [notice, setNotice] = useState("");
  const [showTrends, setShowTrends] = useState(false);
  const [range, setRange] = useState("This week");
  const [language, setLanguage] = useState("English");
  const [callStep, setCallStep] = useState(-1);
  const [callPatient, setCallPatient] = useState(initialPatients[0].name);
  const [speech, setSpeech] = useState(false);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(""), 4500);
      return () => clearTimeout(id);
    }
  }, [notice]);
  const high = patients.filter((p) => p.risk === "High risk").length;
  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) &&
      (riskFilter === "All patients" || p.risk === riskFilter),
  );
  const go = (label: string) => {
    setView(label);
    setQuery("");
  };

  return (
    <div className="min-h-screen bg-[#f0f7f5] font-sans text-[#233b35] overflow-x-hidden">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[228px] flex-col border-r border-[#e2e8e4] bg-[#fcfdfc] lg:flex">
        <a
          href="#"
          onClick={() => go("Overview")}
          aria-label="CuraLink home"
          className="h-24 flex items-center px-5 focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <CuraLinkLogo />
        </a>
        <div className="px-4 pt-4">
          <p className="px-3 mb-4 text-xs tracking-[.13em] text-slate-600">CARE WORKSPACE</p>
          <nav className="space-y-2">
            {nav.map((item) => (
              <button
                key={item.label}
                onClick={() => go(item.label)}
                aria-current={view === item.label ? "page" : undefined}
                className={`w-full min-h-12 flex items-center gap-3 rounded-lg px-3 text-sm text-left cursor-pointer focus-visible:ring-2 focus-visible:ring-teal-600 ${view === item.label ? "bg-[#e5f2ec] text-[#08745d] font-semibold" : "text-slate-600 hover:bg-slate-100"}`}
              >
                <Icon name={item.icon} />
                {item.label}
                {item.label === "Follow-up calls" && (
                  <span className="ml-auto w-2 h-2 bg-teal-600 rounded-full" />
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="border-t border-[#e2e8e4] px-5 py-3">
          {[
            { label: "Implementation", icon: "settings" as IconName },
            { label: "Help & resources", icon: "help" as IconName },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => go(item.label)}
              className="flex items-center gap-3 min-h-11 text-sm text-slate-600"
            >
              <Icon name={item.icon} />
              {item.label}
            </button>
          ))}
        </div>
        <div className="border-t border-[#e2e8e4] px-5 py-5 flex gap-3 items-center">
          <span className="h-10 w-10 rounded-full bg-[#e3ebe5] flex items-center justify-center font-semibold text-sm">
            SC
          </span>
          <div>
            <p className="text-sm font-semibold">Dr. Sarah Chen</p>
            <p className="text-xs text-slate-600">Care team · Demo</p>
          </div>
          <span className="ml-auto text-slate-600">⌄</span>
        </div>
      </aside>
      <div className="lg:ml-[228px]">
        <header className="min-h-16 border-b border-[#e2e8e4] bg-white px-5 md:px-6 flex flex-wrap items-center justify-between gap-3 py-2">
          {account ? (
            <AccountMenu name={account.name} roleLabel="Clinician" onSignOut={account.onSignOut} />
          ) : (
            <>
              <RoleSwitch role="Doctor" onChange={onRoleChange} />
            </>
          )}
          <div className="flex items-center gap-2 text-sm">
            <span className="font-semibold">CuraLink</span>
            <span className="hidden xl:inline text-slate-600">/ Maple Health</span>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Automated call language"
              className="min-h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm"
            >
              {Object.keys(callScript).map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <button
              aria-pressed={speech}
              onClick={() => setSpeech(!speech)}
              className={`${button} border ${speech ? "border-teal-700 bg-teal-50 text-teal-900" : "border-slate-200 bg-white text-slate-700"}`}
            >
              <Icon name="voice" />
              <span className="hidden md:inline">{speech ? "Speech on" : "Speech off"}</span>
            </button>
            <button
              aria-label="View clinical alerts"
              onClick={() => {
                go("Overview");
                setNotice(`${high} high-risk patient needs clinical review.`);
              }}
              className="relative min-h-11 w-11 flex justify-center items-center border-l border-slate-200"
            >
              <Icon name="bell" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-orange-600" />
            </button>
            <span className="h-9 w-9 rounded-full bg-[#eee2d3] flex items-center justify-center text-xs font-semibold">
              SC
            </span>
          </div>
          <select
            aria-label="Navigation"
            value={view}
            onChange={(e) => go(e.target.value)}
            className="lg:hidden w-full min-h-11 border border-slate-200 rounded-lg px-3"
          >
            {[...nav.map((n) => n.label), "Implementation", "Help & resources"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </header>
        <main className="mx-auto max-w-[1550px] p-5 md:p-6">
          <div
            className={`flex flex-wrap gap-3 items-center mb-5 ${view === "Overview" ? "justify-end" : "justify-between"}`}
          >
            {view !== "Overview" && (
              <div>
                <h1 className="text-2xl font-semibold tracking-tight">{view}</h1>
                <p className="text-sm text-slate-600 mt-1">Maple Health</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {view === "Overview" && (
                <button
                  aria-expanded={showTrends}
                  onClick={() => setShowTrends(!showTrends)}
                  className={`${button} border border-slate-200 bg-white`}
                >
                  <Icon name="chart" />
                  {showTrends ? "Hide trends" : "Show trends"}
                </button>
              )}
              <button
                onClick={() => setAdd(true)}
                className={`${button} bg-[#087e65] text-white shadow-sm`}
              >
                <Icon name="plus" />
                New discharge
              </button>
            </div>
          </div>

          {view === "Overview" && (
            <>
              <AppointmentRequests />
              {logs.length > 0 && (
                <section className="rounded-xl border border-[#e6e9e7] bg-white p-5 mb-6">
                  <h2 className="font-semibold flex gap-2 items-center">
                    <Icon name="voice" className="text-teal-800" />
                    Recent recovery check-ins
                  </h2>
                  <p className="text-sm text-slate-600 mt-2">
                    Shared between both demo views in this session. No live clinical monitoring.
                  </p>
                  <ul className="mt-3 space-y-2">
                    {logs.slice(0, 4).map((log, i) => (
                      <li key={i} className="text-sm leading-6 border-t border-slate-100 pt-2">
                        {log}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {showTrends && <TrendsPanel range={range} setRange={setRange} go={go} />}
            </>
          )}

          {(view === "Overview" || view === "Patients") && (
            <PatientsPanel
              view={view}
              patients={patients}
              filtered={filtered}
              query={query}
              setQuery={setQuery}
              riskFilter={riskFilter}
              setRiskFilter={setRiskFilter}
              resolved={resolved}
              go={go}
              onSelect={setSelected}
              onReviewHighRisk={() => {
                go("Patients");
                setRiskFilter("High risk");
              }}
              onPreviewPatient={account ? undefined : () => onRoleChange("Patient")}
            />
          )}
          {view === "Follow-up calls" && (
            <FollowUpCalls
              patients={patients}
              language={language}
              setLanguage={setLanguage}
              speech={speech}
              setSpeech={setSpeech}
              callStep={callStep}
              setCallStep={setCallStep}
              callPatient={callPatient}
              setCallPatient={setCallPatient}
              logs={logs}
              setLogs={setLogs}
              setNotice={setNotice}
            />
          )}
          {view === "Medications" && (
            <MedicationsView
              taken={taken}
              recordMedication={recordMedication}
              setNotice={setNotice}
              go={go}
            />
          )}
          {view === "Impact & insights" && <ImpactView />}
          {(view === "Implementation" || view === "Help & resources") && <ImplementationView />}
          <footer className="mt-7 flex flex-wrap justify-between gap-3 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <Icon name="shield" className="!h-3.5 !w-3.5" />
              Designed for trust. Built around people.
            </span>
            <span>Hackathon prototype · Fictional data · No live clinical monitoring</span>
          </footer>
        </main>
      </div>
      {notice && (
        <div
          role="status"
          className="fixed bottom-6 left-5 right-5 md:left-auto md:max-w-md z-[60] rounded-xl bg-[#153f34] text-white p-4 shadow-xl text-sm"
        >
          {notice}
        </div>
      )}
      {selected && (
        <PatientModal
          patient={selected}
          close={() => setSelected(null)}
          onPreviewCheckIn={() => {
            setCallPatient(selected.name);
            setSelected(null);
            go("Follow-up calls");
          }}
          onAcknowledge={() => {
            setResolved(true);
            setSelected(null);
            setNotice("Review acknowledged in this session. No real provider was contacted.");
          }}
        />
      )}
      {add && (
        <NewDischargeModal
          close={() => setAdd(false)}
          onCreate={(patient) => {
            setPatients((p) => [...p, patient]);
            setAdd(false);
            go("Patients");
            setNotice("Fictional discharge record saved in this browser.");
          }}
        />
      )}
    </div>
  );
}
