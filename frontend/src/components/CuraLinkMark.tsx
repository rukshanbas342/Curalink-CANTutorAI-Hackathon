// Transparent CuraLink logo (two linked hearts with a magnifier and cross), drawn as SVG so it
// reads on any background. Colours come from CSS variables (--logo-*), which the patient app's
// dark and high-contrast modes override in index.css. The PNG logo is unchanged elsewhere.
export function CuraLinkMark({
  wordmark = true,
  className = "",
  wordmarkClassName = "",
}: {
  /** Show the "CuraLink" name next to the mark. */
  wordmark?: boolean;
  className?: string;
  /** Extra classes for the name, e.g. to hide it in tight layouts. */
  wordmarkClassName?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg
        viewBox="0 0 64 50"
        className="h-9 w-auto shrink-0"
        role={wordmark ? undefined : "img"}
        aria-hidden={wordmark ? true : undefined}
        aria-label={wordmark ? undefined : "CuraLink"}
      >
        <g fill="none" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round">
          {/* Right (lighter) heart first, so the left heart's lower stroke links over it. */}
          <path
            d="M38 44 23.5 29.5a8.6 8.6 0 0 1 14.5-12 8.6 8.6 0 0 1 14.5 12L38 44Z"
            stroke="var(--logo-b, #7aa98f)"
          />
          <path
            d="M24 44 9.5 29.5a8.6 8.6 0 0 1 14.5-12 8.6 8.6 0 0 1 14.5 12L24 44Z"
            stroke="var(--logo-a, #0c5743)"
          />
        </g>
        {/* Magnifier with cross */}
        <circle cx="31" cy="25" r="10.2" fill="var(--logo-bg, #ffffff)" />
        <circle
          cx="31"
          cy="25"
          r="6.6"
          fill="none"
          stroke="var(--logo-a, #0c5743)"
          strokeWidth="2.8"
        />
        <path
          d="m36 30 4.4 4.4"
          stroke="var(--logo-a, #0c5743)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M31 21.6v6.8M27.6 25h6.8"
          stroke="var(--logo-a, #0c5743)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      {wordmark && (
        <span
          className={`text-lg font-semibold tracking-tight whitespace-nowrap text-[var(--logo-text,#123c32)] ${wordmarkClassName}`}
        >
          CuraLink
        </span>
      )}
    </span>
  );
}
