import { Icon, type IconName } from "../../components/Icon";
import { Badge, button, panel } from "../../components/ui";
import type { Patient } from "../../types";

export function PatientsPanel({
  view,
  patients,
  filtered,
  query,
  setQuery,
  riskFilter,
  setRiskFilter,
  resolved,
  go,
  onSelect,
  onReviewHighRisk,
  onPreviewPatient,
}: {
  view: string;
  patients: Patient[];
  filtered: Patient[];
  query: string;
  setQuery: (q: string) => void;
  riskFilter: string;
  setRiskFilter: (r: string) => void;
  resolved: boolean;
  go: (view: string) => void;
  onSelect: (p: Patient) => void;
  onReviewHighRisk: () => void;
  /** Omitted for signed-in clinicians, who can't switch into the patient workspace. */
  onPreviewPatient?: () => void;
}) {
  return (
    <section className="grid xl:grid-cols-[minmax(0,1fr)_280px] gap-4">
      <div className={`${panel} min-w-0`}>
        <div className="p-5 flex justify-between items-center gap-3">
          <div>
            <h2 className="font-semibold">
              Your patients{" "}
              <span className="ml-1 rounded-md bg-slate-100 px-2 py-1 text-xs text-slate-600">
                {patients.length}
              </span>
            </h2>
            <p className="text-sm text-slate-600 mt-1">Every recovery, one connected view.</p>
          </div>
          {view === "Overview" && (
            <button
              className="text-xs text-teal-800 font-semibold min-h-11 flex items-center gap-1"
              onClick={() => go("Patients")}
            >
              View all
              <Icon name="arrow" className="!w-4 !h-4" />
            </button>
          )}
        </div>
        <div className="px-5 pb-4 flex flex-wrap gap-3">
          <div className="flex flex-1 min-w-40 items-center border border-slate-200 rounded-lg px-3 gap-2">
            <Icon name="search" className="text-slate-600 !w-4 !h-4" />
            <input
              aria-label="Search patients"
              placeholder="Search patients..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-h-11 text-sm w-full outline-none bg-transparent"
            />
          </div>
          <select
            aria-label="Filter by risk"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="min-h-11 text-xs border border-slate-200 rounded-lg px-3"
          >
            {["All patients", "High risk", "Moderate", "On track"].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#f8faf9] text-xs text-slate-600 border-y border-slate-100">
              <tr>
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-3 py-3 font-medium">Recovery</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium">Adherence</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr
                  key={p.name}
                  className="border-b border-slate-100 last:border-0 hover:bg-teal-50/40"
                >
                  <td className="pl-5 pr-2 py-4">
                    <button
                      onClick={() => onSelect(p)}
                      className="flex items-center gap-3 text-left min-h-11 focus-visible:ring-2 focus-visible:ring-teal-600"
                    >
                      <span
                        className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold ${p.color}`}
                      >
                        {p.initials}
                      </span>
                      <span className="whitespace-nowrap">
                        <span className="font-medium block">{p.name}</span>
                        <span className="text-xs text-slate-600">
                          {p.age} yrs · {p.language}
                        </span>
                      </span>
                    </button>
                  </td>
                  <td className="px-3">
                    <span className="whitespace-nowrap">Day {p.day}</span>
                    <p className="text-xs text-slate-600 mt-1 max-w-32 truncate">{p.condition}</p>
                  </td>
                  <td className="px-3">
                    <Badge risk={p.risk} />
                  </td>
                  <td className="px-3">
                    <span>{p.adherence}%</span>
                    <div className="h-1 w-14 mt-2 bg-slate-100 rounded-full">
                      <div
                        className="h-1 bg-teal-600 rounded-full"
                        style={{ width: `${p.adherence}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <p className="p-6 text-sm text-slate-600">No patients match these filters.</p>
          )}
        </div>
      </div>
      <aside className="space-y-4 min-w-0">
        <section className={`${panel} p-4`}>
          <h2 className="font-semibold flex items-center gap-2">
            <Icon name="clock" className="text-teal-800" />
            Patient follow-ups
          </h2>
          <p className="text-sm text-slate-600 leading-6 mt-2">
            Manage recovery check-ins and medication reminders. Optional automated voice calls help
            patients follow along.
          </p>
          <div className="flex justify-between text-sm py-3 mt-2 border-y border-slate-100">
            <span className="text-slate-600">Demo queue</span>
            <strong>{patients.length} patients</strong>
          </div>
          <button
            onClick={() => go("Follow-up calls")}
            className={`${button} border border-teal-200 text-teal-900 w-full mt-4`}
          >
            Preview automated call
            <Icon name="arrow" />
          </button>
        </section>
        <section className={`${panel} p-4`}>
          <h2 className="font-semibold">Quick actions</h2>
          {[
            {
              label: "Review high-risk patients",
              icon: "alert" as IconName,
              action: onReviewHighRisk,
            },
            {
              label: "Check medication logs",
              icon: "pill" as IconName,
              action: () => go("Medications"),
            },
            ...(onPreviewPatient
              ? [
                  {
                    label: "Preview patient experience",
                    icon: "people" as IconName,
                    action: onPreviewPatient,
                  },
                ]
              : []),
          ].map((a) => (
            <button
              key={a.label}
              onClick={a.action}
              className="flex items-center gap-2 text-sm min-h-12 text-teal-900 w-full text-left border-b border-slate-100 last:border-0 focus-visible:ring-2 focus-visible:ring-teal-600"
            >
              <Icon name={a.icon} className="!h-4 !w-4" />
              {a.label}
              <Icon name="arrow" className="ml-auto !h-4 !w-4" />
            </button>
          ))}
        </section>
        {resolved && (
          <p className="text-sm text-teal-800 flex gap-2 p-3">
            <Icon name="check" />
            Demo review acknowledged.
          </p>
        )}
      </aside>
    </section>
  );
}
