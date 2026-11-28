import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";

export function TrendsPanel({
  range,
  setRange,
  go,
}: {
  range: string;
  setRange: (r: string) => void;
  go: (view: string) => void;
}) {
  return (
    <section className="grid xl:grid-cols-[1.8fr_1fr] gap-4 mb-4">
      <div className={`${panel} p-6`}>
        <div className="flex justify-between gap-3">
          <div>
            <h2 className="font-semibold">Recovery at a glance</h2>
            <p className="text-sm text-slate-600 mt-1">Small check-ins. Meaningful progress.</p>
          </div>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            aria-label="Chart period"
            className="text-xs border border-slate-200 rounded-lg px-3 min-h-11 h-11"
          >
            <option>This week</option>
            <option>Last week</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-5 text-xs mt-5 mb-2">
          <span className="flex items-center gap-2">
            <i className="w-2 h-2 rounded-full bg-teal-600" />
            Medication adherence
          </span>
          <span className="flex items-center gap-2">
            <i className="w-2 h-2 rounded-full bg-[#abbeb2]" />
            Recovery check-ins
          </span>
          <span className="ml-auto text-slate-600">Illustrative trend</span>
        </div>
        <svg
          viewBox="0 0 650 195"
          role="img"
          aria-label={`${range} illustrative recovery trends, not measured outcomes`}
          className="w-full mt-3"
        >
          <defs>
            <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#d0e9dd" stopOpacity=".65" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[20, 65, 110, 155].map((y, i) => (
            <g key={y}>
              <line x1="40" x2="635" y1={y} y2={y} stroke="#e9eeeb" strokeDasharray="4 4" />
              <text x="0" y={y + 4} fill="#647168" fontSize="12">
                {100 - i * 10}%
              </text>
            </g>
          ))}
          <path
            d={
              range === "This week"
                ? "M45 122C90 122 100 90 143 98S220 80 240 85S310 33 340 48S410 40 440 42S510 18 537 30S600 22 635 20V160H45Z"
                : "M45 150L143 130L240 140L340 100L440 115L537 70L635 55V160H45Z"
            }
            fill="url(#area)"
          />
          <path
            d="M45 145C100 145 110 117 143 122S210 105 240 110S310 70 340 85S410 65 440 75S510 53 537 65S600 40 635 45"
            stroke="#a6b9ab"
            strokeWidth="2.5"
            strokeDasharray="5 5"
            fill="none"
          />
          <path
            d={
              range === "This week"
                ? "M45 122C90 122 100 90 143 98S220 80 240 85S310 33 340 48S410 40 440 42S510 18 537 30S600 22 635 20"
                : "M45 150L143 130L240 140L340 100L440 115L537 70L635 55"
            }
            fill="none"
            stroke="#18856a"
            strokeWidth="3"
          />
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
            <text x={45 + i * 97} y="188" textAnchor="middle" fontSize="12" fill="#647168" key={d}>
              {d}
            </text>
          ))}
        </svg>
      </div>
      <div className="rounded-xl bg-[#eaf3ee] border border-[#dbe9e0] p-6 relative overflow-hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-teal-800">
          <Icon name="voice" />
          Voice guidance{" "}
          <span className="text-xs font-normal border border-teal-200 rounded px-2 py-0.5">
            VOICE-FIRST CARE
          </span>
        </div>
        <h2 className="text-2xl font-semibold tracking-tight mt-4 max-w-64 leading-8">
          Care that speaks
          <br />
          their language.
        </h2>
        <p className="text-sm text-slate-600 mt-3 leading-6 max-w-72">
          A familiar voice. Clear medication guidance. A check-in that catches what matters.
        </p>
        <div className="flex items-center gap-1 h-10 my-3" aria-hidden="true">
          {Array.from({ length: 39 }, (_, i) => (
            <span
              key={i}
              className="w-1 rounded-full bg-[#6ba58b]"
              style={{
                height: `${7 + Math.abs(Math.sin(i * 1.7)) * (i > 10 && i < 29 ? 30 : 15)}px`,
              }}
            />
          ))}
        </div>
        <button
          onClick={() => go("Follow-up calls")}
          className={`${button} bg-white border border-[#cfdfd4] text-teal-900 w-full justify-between`}
        >
          Preview a reminder call
          <Icon name="arrow" />
        </button>
        <p className="text-xs text-slate-600 mt-3 text-center">
          Multilingual · Accessible · Human-centred
        </p>
      </div>
    </section>
  );
}
