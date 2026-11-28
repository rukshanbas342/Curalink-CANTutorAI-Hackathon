// Keeps server data fresh without Realtime: refreshes on an interval while the tab is visible,
// and immediately when the person comes back to the tab.
//
// The database has no Realtime publication for appointment_requests yet (adding one is a
// schema change for the backend owner). If one is added, a postgres_changes subscription can
// call the same refresh function and this hook can stay as the fallback.
import { useEffect, useRef } from "react";

export const LIVE_REFRESH_MS = 15_000;

export function useLiveRefresh(
  refresh: () => void,
  { enabled, intervalMs = LIVE_REFRESH_MS }: { enabled: boolean; intervalMs?: number },
) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });

  useEffect(() => {
    if (!enabled) return;
    const visible = () => document.visibilityState === "visible";
    const onReturn = () => visible() && latest.current();
    const timer = window.setInterval(() => visible() && latest.current(), intervalMs);
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [enabled, intervalMs]);
}
