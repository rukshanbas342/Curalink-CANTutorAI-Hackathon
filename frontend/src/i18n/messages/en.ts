// English interface text. This file defines every message key; other languages must match it.
// Placeholders such as {name} are filled in by t("key", { name }).
// Clinical wording must be approved by the medical science teammate before the demo.

export const en = {
  // Shell and navigation
  "app.skip": "Skip to main content",
  "app.home": "CuraLink home",
  "app.greeting": "Hello, {name}",
  "nav.label": "Patient navigation",
  "nav.home": "Home",
  "nav.appointments": "Appointments",
  "nav.medications": "Medications",
  "nav.carePlan": "Care plan",
  "nav.documents": "Documents",
  "role.group": "Demo experience",
  "role.doctor": "Doctor view",
  "role.patient": "Patient view",
  "lang.label": "Language",
  "lang.changed": "Language changed to English",
  "common.close": "Close",
  "common.back": "Back",
  "common.emergency": "For sudden or severe symptoms, call 911.",

  // Home
  "home.nextSteps": "Your next steps",
  "home.tasksDone": "{done} of 2 daily tasks",
  "home.taskMed": "Take your morning medicine",
  "home.taskMedDone": "3 of 3 doses recorded in the demo",
  "home.taskMedPending": "2 of 3 doses recorded in the demo",
  "home.taskCheckin": "Complete your recovery check-in",
  "home.taskCheckinDone": "Saved in this session",
  "home.taskCheckinPending": "Let us know how you are feeling",
  "home.taskPlan": "Review your discharge plan",
  "home.taskPlanDetail": "Your next appointment and care instructions",
  "home.dailyCheck": "Daily health check",
  "home.feeling": "How are you feeling?",
  "home.feelingText":
    "Keep your care team in the loop. Complete a quick recovery check-in with optional read-aloud.",
  "home.checkinStart": "Complete check-in",
  "home.checkinAgain": "Check in again",
  "home.checkinMeta": "Read-aloud available · 2 minutes",
  "home.voiceTitle": "Ask CuraLink",
  "home.voiceText":
    "Say “Explain my discharge instructions” or “Find a doctor who speaks Punjabi”.",
  "home.voiceCta": "Start talking",
  "home.followUp": "My follow-up",
  "home.followUpNone": "No follow-up requested yet. Find a doctor who speaks your language.",
  "home.careTeam": "My care team",
  "home.careTeamReviewed":
    "The clinician acknowledged the demo review. This is not medical clearance.",
  "home.careTeamPending":
    "Your care team can review your check-in in the doctor view of this demo.",
  "home.documents": "My documents",
  "home.documentsText":
    "Read or listen to your discharge summary and medication instructions in your language.",

  // Medications
  "meds.title": "Your morning medicines",
  "meds.disclaimer":
    "Fictional plan only. Always follow your signed prescription and pharmacist’s instructions.",
  "meds.furosemideDose": "20 mg · Once each morning",
  "meds.ramiprilDose": "5 mg · Once daily",
  "meds.bisoprololDose": "2.5 mg · Once daily",
  "meds.taken": "Recorded as taken",
  "meds.notTaken": "Not recorded today",
  "meds.markTaken": "Mark as taken",
  "meds.undo": "Taken · Undo",
  "meds.sampleLog": "Taken · sample log",
  "meds.missed":
    "Missed a dose or unsure? Ask your pharmacist or care team. Do not double your dose based on this demo.",
  "meds.listen": "Listen to medication instructions",

  // Care plan
  "plan.eyebrow": "Your take-home plan",
  "plan.title": "Recovering from heart failure",
  "plan.intro":
    "This fictional summary shows how CuraLink can make a clinician-approved discharge plan easier to follow. It is not personal medical advice.",
  "plan.step1Title": "Follow your medication plan",
  "plan.step1":
    "Take medicines exactly as prescribed. Ask your pharmacist if instructions are unclear.",
  "plan.step2Title": "Notice changes early",
  "plan.step2":
    "New or worsening symptoms need assessment. Contact your care provider; this prototype cannot arrange care.",
  "plan.step3Title": "Keep your follow-up appointment",
  "plan.step3":
    "Request a follow-up about 7 days after discharge. Nothing is booked until you confirm.",
  "plan.notAlone": "You’re not doing this alone",
  "plan.team": "Dr. Sarah Chen · Maple Health transitional care",
  "plan.help":
    "Use the contact details on your real discharge paperwork for help. For sudden or severe breathing difficulty, call 911.",
  "plan.tryCheckin": "Start a health check-in",
  "plan.listen": "Listen to discharge summary",

  // Health check-in
  "checkin.title": "Let’s take it one step at a time.",
  "checkin.intro":
    "Listen or read, then choose your answer. No microphone, real call, or recording is used.",
  "checkin.slower": "Slower read-aloud",
  "checkin.readDefault": "Read-aloud uses your device’s available voices.",
  "checkin.readUnavailable": "Read-aloud is unavailable. Please use the text on screen.",
  "checkin.voiceUnavailable": "This voice is unavailable on your device. The text is still shown.",
  "checkin.readRequested": "Reading aloud. Voice availability depends on your device.",
  "checkin.stopped": "Read-aloud stopped.",
  "checkin.daily": "Your daily check-in",
  "checkin.ready": "Ready when you are",
  "checkin.step": "Step {n} of 4",
  "checkin.consentQuestion":
    "Before we start, may CuraLink use your answers for this fictional recovery check-in?",
  "checkin.consent":
    "I understand this is a demo and agree to continue. My answers will be visible in the doctor view in this session.",
  "checkin.begin": "Begin check-in",
  "checkin.script1":
    "Hello Margaret. I am your automated CuraLink recovery assistant. With your permission, let’s check how you are feeling.",
  "checkin.script2":
    "Have you taken your morning medication? Select an answer below. If you missed a dose, ask your pharmacist for advice. Do not double up.",
  "checkin.script3": "How is your breathing compared with when you left hospital?",
  "checkin.script4":
    "Thank you. Your check-in is saved in this demo. For severe or sudden breathing difficulty, call 911.",
  "checkin.listen": "Listen / repeat",
  "checkin.stop": "Stop audio",
  "checkin.imReady": "I’m ready",
  "checkin.took": "Yes, I took it",
  "checkin.missed": "I missed it / I’m not sure",
  "checkin.breathing": "My breathing feels",
  "checkin.choose": "Choose an answer",
  "checkin.same": "The same or better",
  "checkin.worse": "More breathless than usual",
  "checkin.emergency": "If symptoms are severe or sudden, call 911 now. Do not wait for this app.",
  "checkin.save": "Save demo check-in",
  "checkin.flagged":
    "Your increased breathlessness is flagged in the demo doctor view. No actual clinician has been contacted. Please contact your care provider promptly for new or worsening symptoms.",
  "checkin.complete":
    "Your check-in is complete and visible in the demo doctor view. Continue to follow your signed discharge plan.",
  "checkin.medResponse": "Medication response: {answer}",
  "checkin.back": "Back to home",

  // Appointments page
  "appt.sections": "Appointment sections",
  "appt.tabMine": "My appointments",
  "appt.tabFind": "Find a doctor",
  "appt.tabSaved": "Saved doctors",
  "appt.title": "Your appointments",
  "appt.none": "No appointment requests yet",
  "appt.noneText": "Find a doctor who speaks your language to request a follow-up.",
  "appt.findCta": "Find a doctor",
  "appt.demoNotice":
    "Booking is not connected to a clinic yet. Requests are saved only in this browser.",

  // Doctor search
  "doctors.title": "Find a doctor",
  "doctors.searchLabel": "Search doctors",
  "doctors.searchPlaceholder": "Name, specialty or language, e.g. Punjabi",
  "doctors.clearSearch": "Clear search",
  "doctors.filters": "Filters",
  "doctors.filtersCount": "Filters ({count})",
  "doctors.specialty": "Specialty",
  "doctors.languages": "Languages I speak",
  "doctors.languagesHelp": "Show doctors who speak any of these languages.",
  "doctors.clearAll": "Clear all",
  "doctors.activeFilters": "Active filters",
  "doctors.removeFilter": "Remove filter: {label}",
  "doctors.results": "Doctors found: {count}",
  "doctors.noResults": "No doctors match your search",
  "doctors.noResultsHelp":
    "Try another name or remove a filter. CuraLink only shows doctors listed in the clinic directory.",
  "doctors.speaks": "Speaks {languages}",
  "doctors.speaksYours": "Speaks your language",
  "doctors.save": "Save {name}",
  "doctors.unsave": "Remove {name} from saved doctors",
  "doctors.availability": "View availability",
  "doctors.portrait": "{name}, illustrative portrait",
  "doctors.specialtyFamily": "Family medicine",
  "doctors.specialtyCardiology": "Cardiology",
  "doctors.specialtyInternal": "Internal medicine",
  "saved.title": "Saved doctors",
  "saved.empty": "No saved doctors yet",
  "saved.emptyText": "Select the heart on a doctor’s card to keep them here.",
  "saved.browse": "Browse doctors",
  "saved.added": "{name} saved",
  "saved.removed": "{name} removed from saved doctors",

  // Booking and confirmation
  "book.title": "Request an appointment",
  "book.illustrative": "Illustrative availability only. This does not contact a real provider.",
  "book.day": "Select a day",
  "book.times": "Available times",
  "book.review": "Review details",
  "account.menuFor": "Account menu for {name}",
  "account.patientRole": "Patient",
  "account.title": "Clinic demo account",
  "account.intro":
    "Sign in with a CuraLink demo account to see the clinic's requests, including ones made by voice.",
  "account.signIn": "Sign in",
  "account.signOut": "Sign out",
  "account.signedIn": "Signed in as {name}. Appointments below come from the clinic system.",
  "appt.liveNotice":
    "Connected to the CuraLink demo clinic. Dr. Sarah Chen reviews each request before it is confirmed.",
  "appt.refresh": "Refresh",
  "appt.loadError": "Could not reach the clinic system. Try again in a moment.",
  "book.connected":
    "Demo times from the connected clinic. Your request stays pending until the doctor confirms it.",
  "book.noSlots": "No times are available to book with this doctor right now.",
  "book.error": "Your request was not sent. Please try again.",
  "book.alreadyRequested":
    "You already have an active request for this follow-up. Cancel it first to choose a different time.",
  "confirm.title": "Review your appointment",
  "confirm.prompt": "Please check these details. Nothing is sent until you select Confirm.",
  "confirm.clinician": "Clinician",
  "confirm.clinic": "Clinic",
  "confirm.location": "Location",
  "confirm.locationPending": "The clinic will share the address when it responds.",
  "confirm.date": "Date",
  "confirm.time": "Time",
  "confirm.timezone": "Time zone",
  "confirm.status": "Status",
  "confirm.confirm": "Confirm",
  "confirm.change": "Change appointment",
  "confirm.cancel": "Cancel appointment",
  "confirm.cancelQuestion": "Cancel this appointment request?",
  "confirm.cancelYes": "Yes, cancel it",
  "confirm.cancelNo": "Keep it",
  "confirm.sending": "Sending…",
  "status.draft": "Not sent yet",
  "status.requested": "Requested",
  "status.confirmed": "Confirmed",
  "status.declined": "Declined",
  "status.cancelled": "Cancelled",
  "status.unavailable": "Slot no longer available",
  "status.draftMessage": "Review the details, then confirm to send your request.",
  "status.requestedMessage": "Your request is saved. The clinic has not confirmed it yet.",
  "status.confirmedMessage": "The clinic confirmed this appointment.",
  "status.declinedMessage": "The clinic declined this request. Please choose another time.",
  "status.cancelledMessage": "This appointment request was cancelled.",
  "status.unavailableMessage":
    "Sorry, this time was just taken by someone else. Please choose another time.",

  // Documents and reader
  "docs.title": "Medical documents",
  "docs.intro": "Read or listen to your documents in the language you prefer.",
  "docs.open": "Open",
  "docs.issued": "Issued {date}",
  "docs.back": "All documents",
  "docs.disclaimer":
    "Fictional documents. Translations must be reviewed by a fluent speaker and your care team.",
  "docs.loadError": "This document could not be loaded. Please try again.",
  "reader.language": "Document language",
  "reader.sections": "Sections",
  "reader.sectionOf": "Section {n} of {total}",
  "reader.play": "Play",
  "reader.pause": "Pause",
  "reader.resume": "Resume",
  "reader.repeat": "Repeat section",
  "reader.slow": "Slower",
  "reader.normal": "Normal speed",
  "reader.stop": "Stop",
  "reader.previous": "Previous section",
  "reader.next": "Next section",
  "reader.controls": "Playback controls",
  "reader.nowReading": "Now reading: {section}",
  "reader.paused": "Paused",
  "reader.stopped": "Playback stopped",
  "reader.finished": "Finished reading",
  "reader.speed": "Speed {rate}×",
  "reader.noVoice": "Your device has no {language} voice. The text is still shown here.",
  "reader.unsupported":
    "Read-aloud is not supported in this browser. The text is still shown here.",
  "reader.translated":
    "Translated from the English original. Ask your care team if anything is unclear.",
  "reader.loading": "Loading translation…",
  "reader.translationMissing":
    "This translation is not available yet. Showing the English original.",

  // Voice OS
  "voice.open": "Ask CuraLink",
  "voice.title": "CuraLink",
  "voice.viaVoiceOS": "Opened by VoiceOS",
  "voice.readHere": "Read aloud here",
  "voice.speakIn": "Speak in",
  "voice.subtitle": "Your healthcare assistant",
  "voice.close": "Close assistant",
  "voice.mode": "Demo data",
  "voice.stateReady": "Tap the microphone and speak",
  "voice.stateListening": "Listening…",
  "voice.stateProcessing": "Working on it…",
  "voice.stateTranscript": "Here’s what I heard",
  "voice.stateTranscriptHelp": "Check it, correct it if needed, then continue.",
  "voice.statePermission": "Microphone access is off",
  "voice.statePermissionHelp":
    "To talk to CuraLink, allow microphone access in your browser’s site settings, then try again. You can also type your request below.",
  "voice.stateUnsupported": "Voice input isn’t available in this browser. Type your request below.",
  "voice.stateError": "Sorry, I didn’t catch that",
  "voice.stateErrorHelp": "Try again, or type your request.",
  "voice.error.network":
    "Chrome couldn’t reach its speech service. Check your internet connection, or use Google Chrome (other browsers often can’t do voice input).",
  "voice.error.microphone":
    "No microphone could be used. On a Mac, open System Settings → Privacy & Security → Microphone and turn on your browser, then reload this page.",
  "voice.error.language":
    "This browser can’t recognise {language} speech. Choose another language under “Speak in”, or type your request.",
  "voice.error.no-speech": "I didn’t hear anything. Tap the microphone, then speak clearly.",
  "voice.error.failed": "Voice input stopped unexpectedly. Try again, or type your request.",
  "voice.start": "Start listening",
  "voice.stop": "Stop listening",
  "voice.retry": "Try again",
  "voice.repeat": "Repeat answer",
  "voice.stopSpeaking": "Stop speaking",
  "voice.continue": "Continue",
  "voice.heardLabel": "What I heard (you can edit it)",
  "voice.typeLabel": "Type your request",
  "voice.typePlaceholder": "e.g. Read my discharge summary",
  "voice.send": "Send",
  "voice.you": "You",
  "voice.assistant": "CuraLink",
  "voice.tryOne": "Try saying",
  "voice.example1": "Explain my discharge instructions in Punjabi",
  "voice.example2": "When is my next appointment?",
  "voice.example3": "Find a doctor who speaks French",
  "voice.example4": "Show me my medical documents",
  "voice.replyDocuments": "I opened your medical documents. Which one would you like?",
  "voice.replyReadDocument": "Here is your {document} in {language}. Shall I read it aloud?",
  "voice.replyRecommendations":
    "Reading your doctor’s recommendations from your discharge summary in {language}.",
  "voice.replyNextAppointment":
    "Your next appointment request is with {doctor} on {date} at {time}. Status: {status}.",
  "voice.replyNoAppointment":
    "You don’t have any appointment requests yet. Would you like to find a doctor?",
  "voice.replyBook":
    "I opened appointments. Choose a doctor and a time, then review the details. Nothing is booked until you confirm.",
  "voice.replyFoundDoctors": "I found {count} doctors who speak {languages}.",
  "voice.replyNoDoctors":
    "No doctors in the directory speak {languages} yet. I kept the filter so you can change it.",
  "voice.replySwitched": "Done. CuraLink is now in English.",
  "voice.checkinStart":
    "Let’s do your daily check-in. In this demo, your answers are shared with your care team. Shall we start? Say yes or no.",
  "voice.checkinMedicine": "Have you taken your morning medicine today? Say yes or no.",
  "voice.checkinMissedNote":
    "If you missed a dose, ask your pharmacist. Do not take two doses at once.",
  "voice.checkinBreathing":
    "How is your breathing compared with when you left hospital: the same or better, or more breathless?",
  "voice.checkinConfirm":
    "Here is your check-in. Morning medicine: {medicine}. Breathing: {breathing}. Shall I save it? Say yes or no.",
  "voice.checkinNotSaved": "Okay. Nothing was saved.",
  "voice.checkinRepeat": "Sorry, I didn’t catch that.",
  "voice.replyBookDoctor":
    "Here are {doctor}’s available times. Choose one, check the details, then confirm. Nothing is booked until you confirm.",
  "voice.replyAnswer": "From your {document}: “{section}”.",
  "voice.replyNotCovered":
    "Your documents don’t answer that, so I won’t guess. Please ask your pharmacist or care team. If it’s urgent, call 911.",
  "voice.replyReading": "Reading your {document} in {language}.",
  "voice.replyAllDoctors":
    "Here are the {count} doctors in the directory. You can filter them by language.",
  "voice.replySpeaking": "Okay, I’ll listen and reply in {language}. The menus stay the same.",
  "voice.replyMedications": "Reading your medication instructions in {language}.",
  "voice.replyEmergency":
    "This sounds urgent. If you have chest pain, severe trouble breathing or feel faint, call 911 now. CuraLink cannot contact emergency services.",
  "voice.replyUnknown":
    "I can help with your documents, medicines, appointments and finding a doctor. Try one of these:",
  "voice.actionRead": "Start reading",
  "voice.actionOpen": "Open {document}",
  "voice.actionFindDoctor": "Find a doctor",
  "voice.actionAppointments": "View appointments",
  "voice.actionDoctors": "Show doctors",
  "voice.readAnswers": "Read answers aloud",

  // Settings
  "nav.settings": "Settings",
  "settings.title": "Settings",
  "settings.intro":
    "Make CuraLink easier to see, read and use. Changes apply straight away and are saved on this device.",
  "settings.display": "Display",
  "settings.theme": "Colour theme",
  "settings.themeLight": "Light",
  "settings.themeDark": "Dark",
  "settings.themeSystem": "Match my device",
  "settings.textSize": "Text size",
  "settings.textDefault": "Default",
  "settings.textLarge": "Large",
  "settings.textLarger": "Extra large",
  "settings.contrast": "Contrast",
  "settings.contrastHelp": "High contrast uses darker text and stronger borders.",
  "settings.contrastStandard": "Standard",
  "settings.contrastHigh": "High contrast",
  "settings.reading": "Reading and motion",
  "settings.spacing": "Reading spacing",
  "settings.spacingHelp": "Adds space between letters, words and lines.",
  "settings.spacingStandard": "Standard",
  "settings.spacingWide": "Wider spacing",
  "settings.motion": "Motion",
  "settings.motionHelp": "Reduce motion turns off animations, such as the listening waveform.",
  "settings.motionSystem": "Match my device",
  "settings.motionReduce": "Reduce motion",
  "settings.language": "Language",
  "settings.languageHelp": "Menus, buttons and messages appear in this language.",
  "settings.reset": "Reset to defaults",
  "settings.saved": "Setting saved",
  "settings.resetDone": "Settings reset to defaults",
} as const;

export type MessageKey = keyof typeof en;
export type Messages = Record<MessageKey, string>;
