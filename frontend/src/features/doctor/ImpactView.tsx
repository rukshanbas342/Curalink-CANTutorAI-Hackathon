// Statistics shown to judges. Verify every figure against its linked source before presenting.
import { panel } from "../../components/ui";

export function ImpactView() {
  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-5">
        {[
          {
            n: "1 in 17",
            title: "Hospital stays involved harm",
            body: "CIHI reported potentially preventable harm in about 1 in 17 hospitalizations in 2022–2023.",
            source: "CIHI · Hospital Harm",
            url: "https://www.cihi.ca/en/hospital-harm",
          },
          {
            n: "$372B",
            title: "Estimated health spending",
            body: "Canada’s total health expenditure was projected to reach $372 billion in 2024—not all of this is avoidable.",
            source: "CIHI · Health expenditure trends",
            url: "https://www.cihi.ca/en/national-health-expenditure-trends",
          },
          {
            n: "23.2%",
            title: "A different mother tongue",
            body: "In the 2021 Census, 23.2% reported a mother tongue other than English or French. This is not a measure of limited proficiency.",
            source: "Statistics Canada · 2021 Census",
            url: "https://www12.statcan.gc.ca/census-recensement/2021/as-sa/98-200-X/2021009/98-200-X2021009-eng.cfm",
          },
        ].map((s) => (
          <article key={s.n} className={`${panel} p-6`}>
            <p className="text-4xl font-semibold text-teal-800">{s.n}</p>
            <h2 className="font-semibold mt-4">{s.title}</h2>
            <p className="text-sm text-slate-600 leading-6 my-3">{s.body}</p>
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm underline text-teal-800 min-h-11 inline-flex items-center"
            >
              {s.source} ↗
            </a>
          </article>
        ))}
      </div>
      <section className={`${panel} p-6`}>
        <h2 className="font-semibold text-xl">Measure the difference. Don’t assume it.</h2>
        <p className="text-sm text-slate-600 leading-7 mt-3">
          Pilot CuraLink with a matched discharge cohort. Compare 30-day unplanned readmissions, ED
          revisits, medication discrepancies, patient comprehension, and staff time. Stratify
          results by language and accessibility needs; include consent and escalation completion
          rates.
        </p>
        <div className="grid md:grid-cols-3 gap-4 mt-6">
          {[
            "Fewer avoidable return visits",
            "Safer medication transitions",
            "More equitable follow-up",
          ].map((x, i) => (
            <div key={x} className="p-4 bg-teal-50 rounded-lg">
              <span className="text-xs text-teal-800">PILOT HYPOTHESIS 0{i + 1}</span>
              <h3 className="text-sm font-semibold mt-2">{x}</h3>
            </div>
          ))}
        </div>
        <p className="mt-5 text-xs text-slate-600">
          No clinical effectiveness or cost savings have been demonstrated by this prototype. An
          approved study is needed before making outcome claims.
        </p>
      </section>
    </div>
  );
}
