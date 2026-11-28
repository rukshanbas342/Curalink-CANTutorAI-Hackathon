// Decorative listening waveform. Hidden from screen readers (the state is announced as text)
// and static when the patient prefers reduced motion.
export function VoiceWaveform({ active, className = "" }: { active: boolean; className?: string }) {
  const bars = [0.5, 0.8, 1, 0.7, 0.9, 0.6, 0.4];
  return (
    <div
      aria-hidden="true"
      className={`flex h-10 items-center justify-center gap-1.5 ${className}`}
    >
      {bars.map((height, i) => (
        <span
          key={i}
          className={`w-1.5 rounded-full ${active ? "curalink-wave-bar bg-teal-600" : "bg-slate-300"}`}
          style={{
            height: `${active ? height * 100 : 25}%`,
            animationDelay: `${i * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
}
