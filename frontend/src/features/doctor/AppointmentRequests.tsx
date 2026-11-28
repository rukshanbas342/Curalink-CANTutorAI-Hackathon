// Appointment requests for the signed-in clinician (Supabase): pending first, with Confirm and
// Decline. Requests made on the website and through VoiceOS both appear here.
// Hidden when Supabase is not configured, so the rest of the doctor demo is unaffected.
import { useCallback, useEffect, useState } from "react";
import { DemoSignIn } from "../../components/auth/DemoSignIn";
import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { formatAppointment } from "../../lib/appointmentService";
import { useDemoAccount } from "../../lib/demoAccount";
import { useLiveRefresh } from "../../lib/useLiveRefresh";
import { supabase } from "../../lib/supabase";
import { rpc, type AppointmentRequestRow } from "../../lib/supabaseAppointmentService";

const LANGUAGE: Record<string, string> = { en: "English", fr: "French", ta: "Tamil" };
const STATUS_STYLE: Record<AppointmentRequestRow["status"], string> = {
  pending: "bg-amber-50 text-amber-900",
  confirmed: "bg-teal-50 text-teal-900",
  declined: "bg-rose-50 text-rose-900",
  cancelled: "bg-slate-100 text-slate-700",
};

export function AppointmentRequests() {
  const demo = useDemoAccount();
  const clinician = demo.account?.role === "clinician" ? demo.account : null;
  const [rows, setRows] = useState<AppointmentRequestRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  /** `quiet` = background refresh: no loading state, and a failure keeps the current list. */
  const load = useCallback(
    async (quiet = false) => {
      if (!supabase || !clinician) return setRows([]);
      if (!quiet) {
        setLoading(true);
        setError("");
      }
      try {
        setRows(await rpc<AppointmentRequestRow[]>(supabase, "list_my_appointments"));
        if (quiet) setError("");
      } catch {
        if (!quiet) setError("Could not load requests from the clinic system. Try Refresh.");
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [clinician?.id],
  );

  useEffect(() => {
    load();
  }, [load]);
  // New requests arrive from patients (website or VoiceOS): keep the list current.
  useLiveRefresh(() => void load(true), { enabled: !!clinician });

  const decide = async (row: AppointmentRequestRow, action: "confirm" | "decline") => {
    if (!supabase) return;
    setBusyId(row.id);
    setError("");
    try {
      const updated = await rpc<AppointmentRequestRow>(supabase, `${action}_appointment`, {
        p_request_id: row.id,
      });
      setRows((list) => list.map((r) => (r.id === updated.id ? updated : r)));
      setMessage(
        `${action === "confirm" ? "Confirmed" : "Declined"} ${row.patientName}'s request.`,
      );
    } catch {
      setError("That change was not saved. Refresh and try again.");
    } finally {
      setBusyId("");
    }
  };

  if (!demo.available) return null;

  const sorted = [...rows].sort(
    (a, b) =>
      Number(b.status === "pending") - Number(a.status === "pending") ||
      a.slotStart.localeCompare(b.slotStart),
  );
  const pending = rows.filter((r) => r.status === "pending").length;

  return (
    <section className={`${panel} p-5 mb-6`} aria-labelledby="appointment-requests-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="appointment-requests-title" className="font-semibold flex gap-2 items-center">
          <Icon name="calendar" className="text-teal-800" />
          Appointment requests
          {clinician && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">
              {pending} pending
            </span>
          )}
        </h2>
        {clinician && (
          <button
            onClick={() => void load()}
            disabled={loading}
            className={`${button} border border-slate-300 disabled:text-slate-400`}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>
        )}
      </div>

      <div className="mt-3">
        <DemoSignIn
          accountName={demo.account?.name ?? null}
          emailPlaceholder="sarah.chen@demo.curalink.test"
          onSignIn={demo.signIn}
          onSignOut={demo.signOut}
          labels={{
            title: "Clinic demo account",
            intro:
              "Sign in as a clinician demo account to review requests from patients, including ones made by voice.",
            email: "Email",
            password: "Password",
            signIn: "Sign in",
            signingIn: "Signing in…",
            signOut: "Sign out",
            signedIn: `Signed in as ${demo.account?.name ?? ""}.`,
            error: "Sign-in failed. Check the email and password and try again.",
          }}
        >
          {demo.account && !clinician && (
            <p className="mt-3 text-sm text-amber-800">
              This is a patient account. Sign out and sign in as a clinician to review requests.
            </p>
          )}
        </DemoSignIn>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-700">
          {error}
        </p>
      )}
      <p role="status" aria-live="polite" className="sr-only">
        {message}
      </p>

      {clinician && (
        <ul className="mt-4 space-y-3">
          {sorted.length === 0 && !loading && (
            <li className="text-sm text-slate-600">No appointment requests yet.</li>
          )}
          {sorted.map((row) => {
            const when = formatAppointment(
              { startsAt: row.slotStart, timeZone: row.timeZone },
              "en-CA",
            );
            return (
              <li
                key={row.id}
                className="rounded-lg border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold">{row.patientName}</p>
                  <p className="text-sm text-slate-700">
                    {when.date} · {when.time} ({when.timeZone})
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Requested in {LANGUAGE[row.language] ?? row.language}
                    {row.declineReason ? ` · Reason: ${row.declineReason}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLE[row.status]}`}
                  >
                    {row.status[0].toUpperCase() + row.status.slice(1)}
                  </span>
                  {row.status === "pending" && (
                    <>
                      <button
                        onClick={() => decide(row, "confirm")}
                        disabled={busyId === row.id}
                        aria-label={`Confirm ${row.patientName}'s appointment on ${when.date} at ${when.time}`}
                        className={`${button} bg-teal-700 text-white disabled:bg-slate-300`}
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => decide(row, "decline")}
                        disabled={busyId === row.id}
                        aria-label={`Decline ${row.patientName}'s appointment on ${when.date} at ${when.time}`}
                        className={`${button} border border-slate-300 disabled:text-slate-400`}
                      >
                        Decline
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
