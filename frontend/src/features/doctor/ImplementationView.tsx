import { Icon } from "../../components/Icon";
import { panel } from "../../components/ui";

const sections = [
  [
    "Canadian deployment",
    "Begin with a clinician-supervised, opt-in discharge pilot at one hospital. Walk-in clinics need explicit follow-up ownership, escalation coverage, and a receiving provider before enrolling patients.",
  ],
  [
    "EMR interoperability",
    "Proposed: read signed discharge summaries and medication lists through vendor-approved HL7 FHIR R4 interfaces (Patient, CarePlan, MedicationRequest). Write back reviewed call summaries via an audited integration queue. No EMR connection exists in this demo.",
  ],
  [
    "Privacy by design",
    "PHIPA in Ontario and applicable provincial laws govern health custodians; PIPEDA may apply to commercial activities. Complete a privacy impact assessment, legal review, data residency and vendor agreements, consent, retention, access and correction workflows. This demo is not compliance-certified.",
  ],
  [
    "Security & patient protection",
    "Production requirements: Canadian-region hosting, TLS in transit, managed encryption at rest, least-privilege roles, MFA, audit trails, key rotation, penetration testing, and incident response. Never use voice alone as proof of identity.",
  ],
  [
    "Accessible by default",
    "Offer plain-language scripts, large text transcripts, repeat and slow-down controls, and interpreter or caregiver handoff with consent. Validate medical translations with qualified reviewers. Browser voice availability varies.",
  ],
  [
    "Clinical safety & boundaries",
    "CuraLink supports care; it cannot diagnose, prescribe, or replace emergency services. Red-flag symptoms need a monitored human escalation pathway. Emergency symptoms should prompt 911. All names and instructions here are fictional.",
  ],
];

export function ImplementationView() {
  return (
    <section className="grid md:grid-cols-2 gap-5">
      {sections.map(([title, text]) => (
        <article key={title} className={`${panel} p-6`}>
          <span className="text-teal-800">
            <Icon name="shield" />
          </span>
          <h2 className="font-semibold mt-4">{title}</h2>
          <p className="text-sm text-slate-600 leading-7 mt-3">{text}</p>
        </article>
      ))}
    </section>
  );
}
