// Doctor view shell: sidebar, header and switching between views.
// To add a page: create a component in this folder, add it to `nav`, and render it below.
import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { CuraLinkMark } from "../../components/CuraLinkMark";
import { Icon, type IconName } from "../../components/Icon";
import { button } from "../../components/ui";
import { UserMenu } from "../../components/auth/UserMenu";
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

const secondaryNav: { label: string; icon: IconName }[] = [
  { label: "Implementation", icon: "settings" },
];

/** Header controls: 44px tall, borders at 3:1 or more against white (WCAG 1.4.11). */
const control =
  "min-h-11 rounded-xl border border-[var(--control-border,#73857f)] bg-white text-sm cursor-pointer hover:border-teal-700";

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
  // Fictional demo clinician when nobody is signed in.
  const doctorName = account?.name || "Dr. Sarah Chen";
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
        {/* Same height and bottom border as the top header, so the logo lines up with it. */}
        <button
          type="button"
          onClick={() => go("Overview")}
          aria-label="CuraLink home"
          className="flex h-16 shrink-0 items-center border-b border-[#e2e8e4] px-5 cursor-pointer"
        >
          <CuraLinkMark />
        </button>
        <div className="px-4 pt-5">
          <p className="mb-3 px-3 text-xs font-semibold tracking-[.13em] text-slate-600">
            CARE WORKSPACE
          </p>
          <nav aria-label="Doctor navigation" className="space-y-1">
            {nav.map((item) => {
              const current = view === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => go(item.label)}
                  aria-current={current ? "page" : undefined}
                  className={`relative flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm cursor-pointer ${
                    current
                      ? "bg-[#e5f2ec] font-semibold text-[#08745d] before:absolute before:inset-y-2 before:-left-4 before:w-[3px] before:rounded-r before:bg-teal-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon name={item.icon} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
        <div className="mt-auto border-t border-[#e2e8e4] px-4 py-3">
          {secondaryNav.map((item) => {
            const current = view === item.label;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => go(item.label)}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm cursor-pointer ${current ? "bg-[#e5f2ec] font-semibold text-[#08745d]" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
              >
                <Icon name={item.icon} />
                {item.label}
              </button>
            );
          })}
        </div>
      </aside>
      <div className="lg:ml-[228px]">
        <header className="border-b border-[#e2e8e4] bg-white">
          <div className="flex flex-wrap items-center gap-x-3 px-4 md:px-6">
            {/* Phones and tablets: the sidebar is hidden, so the logo lives here. */}
            <button
              type="button"
              onClick={() => go("Overview")}
              aria-label="CuraLink home"
              className="@container flex h-16 min-w-0 grow basis-0 items-center rounded-lg cursor-pointer lg:hidden"
            >
              <CuraLinkMark wordmarkClassName="hidden @min-[8.25rem]:inline" />
            </button>
            <p className="hidden h-16 items-center gap-2 text-sm lg:flex">
              <span className="font-semibold">Maple Health</span>
              <span className="text-slate-600">· Care workspace</span>
            </p>
            <div className="ml-auto flex h-16 items-center gap-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Automated call language"
                className={`${control} hidden w-[7.5rem] px-3 sm:block`}
              >
                {Object.keys(callScript).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <button
                type="button"
                aria-pressed={speech}
                aria-label={speech ? "Speech on" : "Speech off"}
                onClick={() => setSpeech(!speech)}
                className={`${control} inline-flex items-center gap-2 px-3 ${speech ? "!border-teal-700 bg-teal-50 text-teal-900" : "text-slate-700"}`}
              >
                <Icon name="voice" />
                <span aria-hidden="true" className="hidden md:inline">
                  {speech ? "Speech on" : "Speech off"}
                </span>
              </button>
              <button
                type="button"
                aria-label="View clinical alerts"
                onClick={() => {
                  go("Overview");
                  setNotice(`${high} high-risk patient needs clinical review.`);
                }}
                className={`${control} relative flex w-11 items-center justify-center text-slate-700`}
              >
                <Icon name="bell" />
                <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-orange-600" />
              </button>
              <UserMenu
                name={doctorName}
                subtitle="Clinician · Maple Health"
                buttonLabel={`Account menu for ${doctorName}`}
                items={[
                  account
                    ? {
                        id: "sign-out",
                        label: "Sign out",
                        icon: "logout",
                        onSelect: account.onSignOut,
                      }
                    : {
                        // Demo without sign-in: the role switch now lives here.
                        id: "patient-view",
                        label: "Patient view",
                        icon: "grid",
                        onSelect: () => onRoleChange("Patient"),
                      },
                ]}
              />
            </div>
            {/* Phones: the call language gets its own line, so the logo row never overflows. */}
            <label className="order-last flex w-full items-center justify-between gap-3 pb-2 text-sm text-slate-700 sm:hidden">
              Call language
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className={`${control} w-[9rem] px-3`}
              >
                {Object.keys(callScript).map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            {/* Phones and tablets: the sidebar's links as a scrollable tab row. */}
            <nav
              aria-label="Doctor navigation"
              className="order-last -mx-3 w-[calc(100%+1.5rem)] overflow-x-auto lg:hidden"
            >
              <ul className="flex min-w-max">
                {[...nav, ...secondaryNav].map((item) => {
                  const current = view === item.label;
                  return (
                    <li key={item.label}>
                      <button
                        type="button"
                        aria-current={current ? "page" : undefined}
                        onClick={() => go(item.label)}
                        className={`flex min-h-12 items-center whitespace-nowrap border-b-[3px] px-3 pt-[3px] text-sm cursor-pointer ${current ? "border-teal-700 font-semibold text-teal-900" : "border-transparent font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"}`}
                      >
                        {item.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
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
                  className={`${button} border border-[var(--control-border,#73857f)] bg-white`}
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
          {view === "Implementation" && <ImplementationView />}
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
