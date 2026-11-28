export type IconName =
  | "grid"
  | "people"
  | "voice"
  | "pill"
  | "chart"
  | "settings"
  | "help"
  | "arrow"
  | "bell"
  | "search"
  | "plus"
  | "check"
  | "clock"
  | "alert"
  | "close"
  | "phone"
  | "shield"
  | "heart"
  | "globe"
  | "document"
  | "play"
  | "pause"
  | "stop"
  | "repeat"
  | "filter"
  | "chevron"
  | "calendar"
  | "pin"
  | "send"
  | "volume"
  | "slow"
  | "previous"
  | "next"
  | "logout";

export function Icon({
  name,
  className = "",
  filled = false,
}: {
  name: IconName;
  className?: string;
  /** Fill the shape (used for the saved-doctor heart). */
  filled?: boolean;
}) {
  const paths: Record<IconName, string> = {
    grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    people:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87",
    voice:
      "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 10v2a7 7 0 0 0 14 0v-2 M12 19v3 M8 22h8",
    pill: "m9 15 6-6 M4 20a5 5 0 0 1 0-7l9-9a5 5 0 0 1 7 7l-9 9a5 5 0 0 1-7 0Z",
    chart: "M4 3v17h17 M8 15l4-5 4 2 5-8",
    settings:
      "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z",
    help: "M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3 M12 17h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    arrow: "M5 12h14 M14 7l5 5-5 5",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4",
    search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    plus: "M12 5v14 M5 12h14",
    check: "m5 12 4 4L19 6",
    clock: "M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    alert: "m12 3 10 18H2L12 3z M12 9v5 M12 17h.01",
    close: "m6 6 12 12 M6 18 18 6",
    phone: "M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 4-8 1-12-3S1 3 5 3z",
    shield: "m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4z m-4 10 3 3 5-6",
    heart:
      "M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 7.8 4c1.8 0 3.3.9 4.2 2.3A4.9 4.9 0 0 1 16.2 4 4.8 4.8 0 0 1 21 8.8c0 6.2-9 11.7-9 11.7z",
    globe:
      "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2a15 15 0 0 1 0 20 M12 2a15 15 0 0 0 0 20",
    document: "M14 3H6v18h12V7z M14 3v4h4 M9 12h6 M9 16h6",
    play: "M7 4v16l13-8z",
    pause: "M7 4h3v16H7z M14 4h3v16h-3z",
    stop: "M6 6h12v12H6z",
    repeat: "M4 12a8 8 0 0 1 14-5.3L20 9 M20 4v5h-5 M20 12a8 8 0 0 1-14 5.3L4 15 M4 20v-5h5",
    filter: "M3 5h18 M6 12h12 M10 19h4",
    chevron: "m6 9 6 6 6-6",
    calendar: "M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5",
    pin: "M12 21s7-6.3 7-12a7 7 0 0 0-14 0c0 5.7 7 12 7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
    send: "M4 12 20 4l-6 16-3-7z M11 13l9-9",
    volume: "M4 9v6h4l5 4V5L8 9z M16.5 8.5a5 5 0 0 1 0 7 M19 6a8.5 8.5 0 0 1 0 12",
    slow: "M12 7v5l-3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    previous: "M18 5v14L8 12z M6 5v14",
    next: "M6 5v14l10-7z M18 5v14",
    logout: "M14 4h5v16h-5 M10 8l-4 4 4 4 M6 12h10",
  };
  return (
    <svg
      className={`w-5 h-5 shrink-0 ${className}`}
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
