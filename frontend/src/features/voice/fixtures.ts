// Fictional sample data so the voice flow works before the backend exists.
// DRAFT TRANSLATIONS: the French and Tamil text below are unreviewed drafts. A fluent speaker
// (and the clinician) must approve them before they are shown to judges or patients.
// Replace getSlots/onBook with the real backend calls when docs/backend-contract.md is ready.
import type { BookingRequest, BookingResult, DischargeDocument, Slot } from "./types.ts";

export const sampleDocument: DischargeDocument = {
  id: "demo-discharge-1",
  patientName: "Margaret Wilson",
  clinicians: [
    {
      id: "dr-chen",
      name: "Dr. Sarah Chen",
      clinic: "Maple Health Family Medicine Clinic",
      timeZone: "America/Toronto",
    },
  ],
  sections: [
    {
      id: "medications",
      kind: "medication",
      title: { en: "Your medicines", fr: "Vos médicaments", ta: "உங்கள் மருந்துகள்" },
      body: {
        en: "Take furosemide 20 mg every morning. Take ramipril 5 mg once a day. Do not double a dose if you miss one. Ask your pharmacist instead.",
        fr: "Prenez 20 mg de furosémide chaque matin. Prenez 5 mg de ramipril une fois par jour. Ne doublez pas la dose si vous en oubliez une. Demandez plutôt conseil à votre pharmacien.",
        ta: "ஒவ்வொரு காலையிலும் ஃபுரோசெமைடு 20 மி.கி. எடுத்துக்கொள்ளுங்கள். ராமிப்ரில் 5 மி.கி. தினமும் ஒரு முறை எடுத்துக்கொள்ளுங்கள். ஒரு வேளை மருந்தைத் தவறவிட்டால் இரட்டிப்பாக எடுக்க வேண்டாம். அதற்குப் பதிலாக உங்கள் மருந்தாளுநரிடம் கேளுங்கள்.",
      },
    },
    {
      id: "follow-up",
      kind: "follow-up",
      title: { en: "Follow-up appointment", fr: "Rendez-vous de suivi", ta: "பின்தொடர் சந்திப்பு" },
      body: {
        en: "See Dr. Sarah Chen at Maple Health Family Medicine Clinic within 7 days of leaving hospital. Bring your medicine list and this discharge summary. Weigh yourself every morning and write it down.",
        fr: "Consultez la Dre Sarah Chen à la clinique de médecine familiale Maple Health dans les 7 jours suivant votre sortie de l’hôpital. Apportez votre liste de médicaments et ce résumé de sortie. Pesez-vous chaque matin et notez votre poids.",
        ta: "மருத்துவமனையிலிருந்து வெளியேறிய 7 நாட்களுக்குள் Maple Health குடும்ப மருத்துவ கிளினிக்கில் டாக்டர் சாரா சென் அவர்களைச் சந்திக்கவும். உங்கள் மருந்துப் பட்டியலையும் இந்த வெளியேற்றச் சுருக்கத்தையும் கொண்டு வாருங்கள். ஒவ்வொரு காலையிலும் உங்கள் எடையைப் பார்த்து அதை எழுதி வையுங்கள்.",
      },
      clinicianId: "dr-chen",
    },
    {
      // English only on purpose: shows the safe fallback when no reviewed translation exists.
      id: "warning-signs",
      kind: "warning-signs",
      title: { en: "When to get help" },
      body: {
        en: "Call 911 for chest pain, severe shortness of breath, or fainting. Call your care team if you gain more than 1 kg in a day.",
      },
    },
  ],
};

export const sampleSlots: Slot[] = [
  { id: "slot-1", clinicianId: "dr-chen", start: "2026-12-02T15:30:00Z", durationMinutes: 20 },
  { id: "slot-2", clinicianId: "dr-chen", start: "2026-12-03T19:00:00Z", durationMinutes: 20 },
];

/**
 * In-memory booking service for demos and tests. A slot can be requested once; asking for it
 * again (or after takeSlot) returns "unavailable", which exercises the retry path.
 */
export function createFixtureBooking(options: { delayMs?: number } = {}) {
  const taken = new Set<string>();
  const requests: BookingRequest[] = [];
  const wait = () => new Promise((r) => setTimeout(r, options.delayMs ?? 400));
  return {
    requests,
    /** Simulates another patient taking a slot. */
    takeSlot: (slotId: string) => taken.add(slotId),
    getSlots: async (clinicianId: string): Promise<Slot[]> => {
      await wait();
      return sampleSlots.filter((s) => s.clinicianId === clinicianId && !taken.has(s.id));
    },
    onBook: async (request: BookingRequest): Promise<BookingResult> => {
      await wait();
      if (taken.has(request.slotId)) return { ok: false, reason: "unavailable" };
      taken.add(request.slotId);
      requests.push(request);
      return { ok: true, requestId: `demo-${requests.length}` };
    },
  };
}
