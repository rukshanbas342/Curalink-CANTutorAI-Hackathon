// Everything the assistant says or shows, per language.
// The French text is a draft: it must be reviewed by a fluent speaker before the demo.
import type { VoiceLanguage, VoiceStatus } from "./types.ts";

const options = (labels: string[]) =>
  labels.map((label, i) => `option ${i + 1}, ${label}`).join("; ");

export const STRINGS = {
  en: {
    locale: "en-CA",
    ui: {
      title: "Voice assistant",
      listen: "Speak",
      stopListening: "Stop listening",
      stop: "Stop",
      readFollowUp: "Read my follow-up instructions",
      repeatSlowly: "Repeat more slowly",
      book: "Book that appointment",
      confirm: "Confirm and send",
      change: "Change time",
      cancel: "Cancel",
      send: "Send",
      inputLabel: "Type or dictate a request",
      inputHint: "With VoiceOS on a Mac, click in this box and hold fn to dictate.",
      youSaid: "You said",
      confirmTitle: "Check your request",
      clinician: "Clinician",
      clinic: "Clinic",
      when: "Date, time and time zone",
      status: {
        idle: "Ready",
        listening: "Listening…",
        processing: "Working…",
        speaking: "Speaking…",
        "mic-denied": "Microphone blocked",
        error: "Something went wrong",
      } satisfies Record<VoiceStatus, string>,
      micDenied:
        "Microphone access is blocked. Allow it in your browser settings, or type your request or use the buttons.",
      noMic: "Voice input is not available in this browser. Type your request or use the buttons.",
      noSpeech: "I didn't hear anything. Try again.",
      micError: "The microphone stopped unexpectedly. Try again, or type your request.",
      disclaimer:
        "Sends an appointment request only. Not monitored continuously and not an emergency service: call 911 in an emergency.",
    },
    prompts: {
      welcome: "Say “Read my follow-up instructions” or use the buttons below.",
      noFollowUp:
        "This discharge summary has no follow-up instructions. Please contact your care team.",
      chooseSection: (labels: string[]) =>
        `There are ${labels.length} follow-up sections: ${options(labels)}. Which one? Say the option number.`,
      notTranslated: (title: string) => `“${title}” has not been reviewed in English yet.`,
      sectionUnavailable: "This section is not available to read aloud. Please ask your care team.",
      nothingToRepeat: "There is nothing to repeat yet. Say “Read my follow-up instructions”.",
      chooseClinician: (labels: string[]) =>
        `Which clinician would you like to book with? ${options(labels)}. Say the option number.`,
      noClinician: "No clinician is listed for this follow-up. Please call your clinic to book.",
      loadingSlots: (name: string) => `Checking available times with ${name}.`,
      slotsFailed: "I couldn't load available times. Nothing was booked. Please try again.",
      noSlots: (name: string, clinic: string) =>
        `There are no available times with ${name} at ${clinic}. Please call the clinic.`,
      offerSlots: (labels: string[]) =>
        `Available times: ${options(labels)}. Say the option number.`,
      confirm: (name: string, clinic: string, when: string) =>
        `Please check your appointment request: ${name}, ${clinic}, ${when}. Say “confirm” to send it, “change” to pick another time, or “cancel”.`,
      sending: "Sending your request.",
      sent: "Your request was sent.",
      slotTaken: "Sorry, that time is no longer available.",
      bookFailed:
        "Your request could not be sent. Nothing was booked. Say “confirm” to try again, or “cancel”.",
      cancelled: "Cancelled. Nothing was sent.",
      invalidChoice: (count: number) => `Please choose an option from 1 to ${count}.`,
      notUnderstood: {
        idle: "Sorry, I didn't understand. You can say “Read my follow-up instructions”, “Repeat that more slowly”, or “Book that appointment”.",
        choosing: "Sorry, I didn't understand. Say the option number, or “cancel”.",
        confirming: "Sorry, I didn't understand. Say “confirm”, “change”, or “cancel”.",
      },
    },
  },
  fr: {
    locale: "fr-CA",
    ui: {
      title: "Assistant vocal",
      listen: "Parler",
      stopListening: "Arrêter l’écoute",
      stop: "Arrêter",
      readFollowUp: "Lire mes instructions de suivi",
      repeatSlowly: "Répéter plus lentement",
      book: "Réserver ce rendez-vous",
      confirm: "Confirmer et envoyer",
      change: "Changer l’heure",
      cancel: "Annuler",
      send: "Envoyer",
      inputLabel: "Tapez ou dictez une demande",
      inputHint: "Avec VoiceOS sur Mac, cliquez dans cette zone et maintenez fn pour dicter.",
      youSaid: "Vous avez dit",
      confirmTitle: "Vérifiez votre demande",
      clinician: "Clinicien ou clinicienne",
      clinic: "Clinique",
      when: "Date, heure et fuseau horaire",
      status: {
        idle: "Prêt",
        listening: "À l’écoute…",
        processing: "Traitement…",
        speaking: "Lecture…",
        "mic-denied": "Microphone bloqué",
        error: "Un problème est survenu",
      } satisfies Record<VoiceStatus, string>,
      micDenied:
        "L’accès au microphone est bloqué. Autorisez-le dans les réglages du navigateur, ou tapez votre demande ou utilisez les boutons.",
      noMic:
        "La saisie vocale n’est pas disponible dans ce navigateur. Tapez votre demande ou utilisez les boutons.",
      noSpeech: "Je n’ai rien entendu. Réessayez.",
      micError: "Le microphone s’est arrêté. Réessayez ou tapez votre demande.",
      disclaimer:
        "Envoie seulement une demande de rendez-vous. Service non surveillé en continu et non destiné aux urgences : en cas d’urgence, composez le 911.",
    },
    prompts: {
      welcome: "Dites « Lis mes instructions de suivi » ou utilisez les boutons ci-dessous.",
      noFollowUp:
        "Ce résumé de sortie ne contient pas d’instructions de suivi. Veuillez contacter votre équipe de soins.",
      chooseSection: (labels: string[]) =>
        `Il y a ${labels.length} sections de suivi : ${options(labels)}. Laquelle ? Dites le numéro de l’option.`,
      notTranslated: (title: string) =>
        `La section « ${title} » n’a pas encore été révisée en français. Voici la version anglaise.`,
      sectionUnavailable:
        "Cette section ne peut pas être lue à voix haute. Veuillez vous adresser à votre équipe de soins.",
      nothingToRepeat:
        "Il n’y a rien à répéter pour l’instant. Dites « Lis mes instructions de suivi ».",
      chooseClinician: (labels: string[]) =>
        `Avec qui voulez-vous prendre rendez-vous ? ${options(labels)}. Dites le numéro de l’option.`,
      noClinician:
        "Aucun clinicien n’est indiqué pour ce suivi. Veuillez appeler votre clinique pour prendre rendez-vous.",
      loadingSlots: (name: string) => `Je vérifie les disponibilités de ${name}.`,
      slotsFailed:
        "Je n’ai pas pu charger les disponibilités. Rien n’a été réservé. Veuillez réessayer.",
      noSlots: (name: string, clinic: string) =>
        `Il n’y a aucune disponibilité avec ${name} à ${clinic}. Veuillez appeler la clinique.`,
      offerSlots: (labels: string[]) =>
        `Disponibilités : ${options(labels)}. Dites le numéro de l’option.`,
      confirm: (name: string, clinic: string, when: string) =>
        `Veuillez vérifier votre demande de rendez-vous : ${name}, ${clinic}, ${when}. Dites « confirmer » pour l’envoyer, « changer » pour choisir une autre heure, ou « annuler ».`,
      sending: "Envoi de votre demande.",
      sent: "Votre demande a été envoyée.",
      slotTaken: "Désolé, cette heure n’est plus disponible.",
      bookFailed:
        "Votre demande n’a pas pu être envoyée. Rien n’a été réservé. Dites « confirmer » pour réessayer, ou « annuler ».",
      cancelled: "Annulé. Rien n’a été envoyé.",
      invalidChoice: (count: number) => `Veuillez choisir une option de 1 à ${count}.`,
      notUnderstood: {
        idle: "Désolé, je n’ai pas compris. Vous pouvez dire « Lis mes instructions de suivi », « Répète plus lentement » ou « Réserve ce rendez-vous ».",
        choosing: "Désolé, je n’ai pas compris. Dites le numéro de l’option, ou « annuler ».",
        confirming: "Désolé, je n’ai pas compris. Dites « confirmer », « changer » ou « annuler ».",
      },
    },
  },
} satisfies Record<VoiceLanguage, unknown>;

export type VoiceStrings = (typeof STRINGS)["en"];
