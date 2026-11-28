/** Full spoken date, time and time zone, e.g. "Wednesday, December 2, 2026 at 10:30 a.m. Eastern Standard Time". */
export function formatSlotTime(startIso: string, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "long",
  }).format(new Date(startIso));
}
