// Fictional demo data only. Never put real patient information in this file.
// FR and TA text is a draft and has NOT been checked by a fluent reviewer.

export type Lang = 'en' | 'fr' | 'ta'

export const patients = {
  A: {
    name: 'Sample Patient A',
    language: 'en' as Lang,
    medication: 'Metformin 500 mg',
    instructions: 'Take at 08:00 with food.',
  },
  B: {
    name: 'Sample Patient B',
    language: 'fr' as Lang,
    medication: 'Lisinopril 10 mg',
    instructions: 'Take at 09:30.',
  },
  C: {
    name: 'Sample Patient C',
    language: 'ta' as Lang,
    medication: 'Atorvastatin 20 mg',
    instructions: 'Take at 21:00.',
  },
}

export type PatientId = keyof typeof patients

export const script: Record<Lang, { questions: string[]; saved: string; emergency: string }> = {
  en: {
    questions: [
      'Did you take your medication as scheduled?',
      'Have you felt dizzy?',
      'Have you had chest pain or trouble breathing?',
    ],
    saved: 'Your check-in was saved.',
    emergency: 'If this is an emergency, call 911 now. CuraLink is not monitored continuously.',
  },
  fr: {
    questions: [
      'Avez-vous pris votre médicament comme prévu ?',
      'Avez-vous eu des étourdissements ?',
      'Avez-vous eu une douleur à la poitrine ou de la difficulté à respirer ?',
    ],
    saved: 'Votre suivi a été enregistré.',
    emergency: "En cas d'urgence, appelez le 911 immédiatement. CuraLink n'est pas surveillé en continu.",
  },
  ta: {
    questions: [
      'உங்கள் மருந்தை நேரப்படி எடுத்தீர்களா?',
      'உங்களுக்கு தலைச்சுற்றல் இருந்ததா?',
      'உங்களுக்கு நெஞ்சு வலி அல்லது மூச்சுத் திணறல் இருந்ததா?',
    ],
    saved: 'உங்கள் பதில்கள் சேமிக்கப்பட்டன.',
    emergency: 'அவசரநிலை என்றால் உடனே 911 ஐ அழைக்கவும். CuraLink தொடர்ந்து கண்காணிக்கப்படுவதில்லை.',
  },
}
