import { useState } from "react";

export function CuraLinkLogo() {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <svg viewBox="0 0 64 56" role="img" aria-label="CuraLink" className="w-16 h-14 shrink-0">
      <path d="M32 50 7 26C-8 8 16-7 32 12 48-7 72 8 57 26Z" fill="#0c5743" />
      <path d="M32 20v19m-9-9h18" stroke="white" strokeWidth="6" strokeLinecap="round" />
    </svg>
  ) : (
    <img
      src="/curelink-heart.png"
      alt="CuraLink"
      onError={() => setFailed(true)}
      className="w-16 h-14 object-contain shrink-0"
    />
  );
}
