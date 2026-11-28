// Texte de l’interface en français. Doit être relu par une personne francophone avant la démo.
import type { Messages } from "./en";

export const fr: Messages = {
  "app.skip": "Aller au contenu principal",
  "app.home": "Accueil CuraLink",
  "app.greeting": "Bonjour, {name}",
  "nav.label": "Navigation patient",
  "nav.home": "Accueil",
  "nav.appointments": "Rendez-vous",
  "nav.medications": "Médicaments",
  "nav.carePlan": "Plan de soins",
  "nav.documents": "Documents",
  "role.group": "Expérience de démonstration",
  "role.doctor": "Vue médecin",
  "role.patient": "Vue patient",
  "lang.label": "Langue",
  "lang.changed": "Langue changée : français",
  "common.close": "Fermer",
  "common.back": "Retour",
  "common.emergency": "En cas de symptômes soudains ou graves, composez le 911.",

  "home.nextSteps": "Vos prochaines étapes",
  "home.tasksDone": "{done} tâche(s) quotidienne(s) sur 2",
  "home.taskMed": "Prendre votre médicament du matin",
  "home.taskMedDone": "3 doses sur 3 enregistrées dans la démo",
  "home.taskMedPending": "2 doses sur 3 enregistrées dans la démo",
  "home.taskCheckin": "Faire votre suivi de rétablissement",
  "home.taskCheckinDone": "Enregistré pendant cette session",
  "home.taskCheckinPending": "Dites-nous comment vous vous sentez",
  "home.taskPlan": "Relire votre plan de sortie",
  "home.taskPlanDetail": "Votre prochain rendez-vous et vos consignes de soins",
  "home.dailyCheck": "Suivi de santé quotidien",
  "home.feeling": "Comment vous sentez-vous ?",
  "home.feelingText":
    "Tenez votre équipe soignante informée. Faites un court suivi de rétablissement, avec lecture à voix haute si vous le souhaitez.",
  "home.checkinStart": "Faire le suivi",
  "home.checkinAgain": "Refaire le suivi",
  "home.checkinMeta": "Lecture à voix haute disponible · 2 minutes",
  "home.voiceTitle": "Demandez à CuraLink",
  "home.voiceText":
    "Dites « Explique mes consignes de sortie » ou « Trouve un médecin qui parle pendjabi ».",
  "home.voiceCta": "Commencer à parler",
  "home.followUp": "Mon suivi",
  "home.followUpNone":
    "Aucun rendez-vous de suivi demandé. Trouvez un médecin qui parle votre langue.",
  "home.careTeam": "Mon équipe soignante",
  "home.careTeamReviewed":
    "Le clinicien a pris connaissance de la revue de démonstration. Ceci n’est pas une autorisation médicale.",
  "home.careTeamPending":
    "Votre équipe soignante peut consulter votre suivi dans la vue médecin de cette démo.",
  "home.documents": "Mes documents",
  "home.documentsText":
    "Lisez ou écoutez votre résumé de sortie et vos consignes de médicaments dans votre langue.",

  "meds.title": "Vos médicaments du matin",
  "meds.disclaimer":
    "Plan fictif uniquement. Suivez toujours votre ordonnance signée et les consignes de votre pharmacien.",
  "meds.furosemideDose": "20 mg · Une fois chaque matin",
  "meds.ramiprilDose": "5 mg · Une fois par jour",
  "meds.bisoprololDose": "2,5 mg · Une fois par jour",
  "meds.taken": "Enregistré comme pris",
  "meds.notTaken": "Non enregistré aujourd’hui",
  "meds.markTaken": "Marquer comme pris",
  "meds.undo": "Pris · Annuler",
  "meds.sampleLog": "Pris · exemple",
  "meds.missed":
    "Dose oubliée ou doute ? Demandez à votre pharmacien ou à votre équipe soignante. Ne doublez pas la dose à cause de cette démo.",
  "meds.listen": "Écouter les consignes de médicaments",

  "plan.eyebrow": "Votre plan de retour à domicile",
  "plan.title": "Se rétablir d’une insuffisance cardiaque",
  "plan.intro":
    "Ce résumé fictif montre comment CuraLink peut rendre un plan de sortie approuvé par un clinicien plus facile à suivre. Ce n’est pas un avis médical personnel.",
  "plan.step1Title": "Suivez votre plan de médicaments",
  "plan.step1":
    "Prenez vos médicaments exactement comme prescrit. Demandez à votre pharmacien si les consignes ne sont pas claires.",
  "plan.step2Title": "Repérez les changements tôt",
  "plan.step2":
    "Tout symptôme nouveau ou qui s’aggrave doit être évalué. Contactez votre prestataire de soins ; ce prototype ne peut pas organiser de soins.",
  "plan.step3Title": "Allez à votre rendez-vous de suivi",
  "plan.step3":
    "Demandez un suivi environ 7 jours après votre sortie. Rien n’est réservé tant que vous ne confirmez pas.",
  "plan.notAlone": "Vous n’êtes pas seul",
  "plan.team": "Dre Sarah Chen · Soins de transition Maple Health",
  "plan.help":
    "Utilisez les coordonnées figurant sur vos vrais documents de sortie. En cas de difficulté respiratoire soudaine ou grave, composez le 911.",
  "plan.tryCheckin": "Commencer un suivi de santé",
  "plan.listen": "Écouter le résumé de sortie",

  "checkin.title": "Avançons une étape à la fois.",
  "checkin.intro":
    "Écoutez ou lisez, puis choisissez votre réponse. Aucun micro, appel réel ni enregistrement n’est utilisé.",
  "checkin.slower": "Lecture plus lente",
  "checkin.readDefault": "La lecture utilise les voix disponibles sur votre appareil.",
  "checkin.readUnavailable":
    "La lecture à voix haute est indisponible. Utilisez le texte à l’écran.",
  "checkin.voiceUnavailable":
    "Cette voix est indisponible sur votre appareil. Le texte reste affiché.",
  "checkin.readRequested": "Lecture en cours. La voix dépend de votre appareil.",
  "checkin.stopped": "Lecture arrêtée.",
  "checkin.daily": "Votre suivi quotidien",
  "checkin.ready": "Quand vous êtes prêt",
  "checkin.step": "Étape {n} sur 4",
  "checkin.consentQuestion":
    "Avant de commencer, CuraLink peut-il utiliser vos réponses pour ce suivi de rétablissement fictif ?",
  "checkin.consent":
    "Je comprends qu’il s’agit d’une démo et j’accepte de continuer. Mes réponses seront visibles dans la vue médecin pendant cette session.",
  "checkin.begin": "Commencer le suivi",
  "checkin.script1":
    "Bonjour Margaret. Je suis votre assistant automatisé CuraLink. Avec votre permission, faisons le point sur votre rétablissement.",
  "checkin.script2":
    "Avez-vous pris vos médicaments ce matin ? Choisissez une réponse ci-dessous. En cas d’oubli, demandez conseil à votre pharmacien. Ne doublez pas la dose.",
  "checkin.script3": "Comment est votre respiration depuis votre sortie de l’hôpital ?",
  "checkin.script4":
    "Merci. Votre suivi est enregistré dans cette démonstration. En cas de difficulté respiratoire grave ou soudaine, composez le 911.",
  "checkin.listen": "Écouter / répéter",
  "checkin.stop": "Arrêter l’audio",
  "checkin.imReady": "Je suis prêt",
  "checkin.took": "Oui, je l’ai pris",
  "checkin.missed": "Je l’ai oublié / Je ne suis pas sûr",
  "checkin.breathing": "Ma respiration est",
  "checkin.choose": "Choisissez une réponse",
  "checkin.same": "Pareille ou meilleure",
  "checkin.worse": "Plus essoufflée que d’habitude",
  "checkin.emergency":
    "Si les symptômes sont graves ou soudains, composez le 911 maintenant. N’attendez pas cette application.",
  "checkin.save": "Enregistrer le suivi de démo",
  "checkin.flagged":
    "Votre essoufflement accru est signalé dans la vue médecin de la démo. Aucun clinicien réel n’a été contacté. Contactez rapidement votre prestataire de soins pour tout symptôme nouveau ou qui s’aggrave.",
  "checkin.complete":
    "Votre suivi est terminé et visible dans la vue médecin de la démo. Continuez à suivre votre plan de sortie signé.",
  "checkin.medResponse": "Réponse sur les médicaments : {answer}",
  "checkin.back": "Retour à l’accueil",

  "appt.sections": "Sections des rendez-vous",
  "appt.tabMine": "Mes rendez-vous",
  "appt.tabFind": "Trouver un médecin",
  "appt.tabSaved": "Médecins enregistrés",
  "appt.title": "Vos rendez-vous",
  "appt.none": "Aucune demande de rendez-vous",
  "appt.noneText": "Trouvez un médecin qui parle votre langue pour demander un suivi.",
  "appt.findCta": "Trouver un médecin",
  "appt.demoNotice":
    "La réservation n’est pas encore reliée à une clinique. Les demandes sont enregistrées uniquement dans ce navigateur.",

  "doctors.title": "Trouver un médecin",
  "doctors.searchLabel": "Rechercher des médecins",
  "doctors.searchPlaceholder": "Nom, spécialité ou langue, p. ex. pendjabi",
  "doctors.clearSearch": "Effacer la recherche",
  "doctors.filters": "Filtres",
  "doctors.filtersCount": "Filtres ({count})",
  "doctors.specialty": "Spécialité",
  "doctors.languages": "Langues que je parle",
  "doctors.languagesHelp": "Afficher les médecins qui parlent au moins une de ces langues.",
  "doctors.clearAll": "Tout effacer",
  "doctors.activeFilters": "Filtres actifs",
  "doctors.removeFilter": "Retirer le filtre : {label}",
  "doctors.results": "Médecins trouvés : {count}",
  "doctors.noResults": "Aucun médecin ne correspond à votre recherche",
  "doctors.noResultsHelp":
    "Essayez un autre nom ou retirez un filtre. CuraLink n’affiche que les médecins inscrits dans l’annuaire de la clinique.",
  "doctors.speaks": "Parle {languages}",
  "doctors.speaksYours": "Parle votre langue",
  "doctors.save": "Enregistrer {name}",
  "doctors.unsave": "Retirer {name} des médecins enregistrés",
  "doctors.availability": "Voir les disponibilités",
  "doctors.portrait": "{name}, portrait d’illustration",
  "doctors.specialtyFamily": "Médecine familiale",
  "doctors.specialtyCardiology": "Cardiologie",
  "doctors.specialtyInternal": "Médecine interne",
  "saved.title": "Médecins enregistrés",
  "saved.empty": "Aucun médecin enregistré",
  "saved.emptyText": "Sélectionnez le cœur sur la fiche d’un médecin pour le garder ici.",
  "saved.browse": "Parcourir les médecins",
  "saved.added": "{name} enregistré",
  "saved.removed": "{name} retiré des médecins enregistrés",

  "book.title": "Demander un rendez-vous",
  "book.illustrative":
    "Disponibilités fournies à titre d’exemple. Aucun vrai prestataire n’est contacté.",
  "book.day": "Choisissez un jour",
  "book.times": "Heures disponibles",
  "book.review": "Vérifier les détails",
  "account.menuFor": "Menu du compte de {name}",
  "account.patientRole": "Patient",
  "account.title": "Compte de démonstration de la clinique",
  "account.intro":
    "Connectez-vous avec un compte de démonstration CuraLink pour voir les demandes de la clinique, y compris celles faites à la voix.",
  "account.signIn": "Se connecter",
  "account.signOut": "Se déconnecter",
  "account.signedIn":
    "Connecté en tant que {name}. Les rendez-vous ci-dessous viennent du système de la clinique.",
  "appt.liveNotice":
    "Connecté à la clinique de démonstration CuraLink. La Dre Sarah Chen examine chaque demande avant de la confirmer.",
  "appt.refresh": "Actualiser",
  "appt.loadError": "Impossible de joindre le système de la clinique. Réessayez dans un instant.",
  "book.connected":
    "Plages de démonstration de la clinique connectée. Votre demande reste en attente jusqu’à ce que le médecin la confirme.",
  "book.noSlots": "Aucune plage n’est disponible avec ce médecin pour le moment.",
  "book.error": "Votre demande n’a pas été envoyée. Veuillez réessayer.",
  "book.alreadyRequested":
    "Vous avez déjà une demande active pour ce suivi. Annulez-la d’abord pour choisir une autre heure.",
  "confirm.title": "Vérifiez votre rendez-vous",
  "confirm.prompt":
    "Vérifiez ces informations. Rien n’est envoyé tant que vous ne sélectionnez pas Confirmer.",
  "confirm.clinician": "Clinicien",
  "confirm.clinic": "Clinique",
  "confirm.location": "Adresse",
  "confirm.locationPending": "La clinique communiquera l’adresse dans sa réponse.",
  "confirm.date": "Date",
  "confirm.time": "Heure",
  "confirm.timezone": "Fuseau horaire",
  "confirm.status": "Statut",
  "confirm.confirm": "Confirmer",
  "confirm.change": "Modifier le rendez-vous",
  "confirm.cancel": "Annuler le rendez-vous",
  "confirm.cancelQuestion": "Annuler cette demande de rendez-vous ?",
  "confirm.cancelYes": "Oui, l’annuler",
  "confirm.cancelNo": "La garder",
  "confirm.sending": "Envoi…",
  "status.draft": "Pas encore envoyé",
  "status.requested": "Demandé",
  "status.confirmed": "Confirmé",
  "status.declined": "Refusé",
  "status.cancelled": "Annulé",
  "status.unavailable": "Créneau plus disponible",
  "status.draftMessage": "Vérifiez les détails, puis confirmez pour envoyer votre demande.",
  "status.requestedMessage":
    "Votre demande est enregistrée. La clinique ne l’a pas encore confirmée.",
  "status.confirmedMessage": "La clinique a confirmé ce rendez-vous.",
  "status.declinedMessage": "La clinique a refusé cette demande. Choisissez un autre horaire.",
  "status.cancelledMessage": "Cette demande de rendez-vous a été annulée.",
  "status.unavailableMessage":
    "Désolé, ce créneau vient d’être pris par quelqu’un d’autre. Choisissez un autre horaire.",

  "docs.title": "Documents médicaux",
  "docs.intro": "Lisez ou écoutez vos documents dans la langue de votre choix.",
  "docs.open": "Ouvrir",
  "docs.issued": "Émis le {date}",
  "docs.back": "Tous les documents",
  "docs.disclaimer":
    "Documents fictifs. Les traductions doivent être relues par une personne qui parle la langue et par votre équipe soignante.",
  "docs.loadError": "Impossible de charger ce document. Réessayez.",
  "reader.language": "Langue du document",
  "reader.sections": "Sections",
  "reader.sectionOf": "Section {n} sur {total}",
  "reader.play": "Lire",
  "reader.pause": "Pause",
  "reader.resume": "Reprendre",
  "reader.repeat": "Répéter la section",
  "reader.slow": "Plus lent",
  "reader.normal": "Vitesse normale",
  "reader.stop": "Arrêter",
  "reader.previous": "Section précédente",
  "reader.next": "Section suivante",
  "reader.controls": "Commandes de lecture",
  "reader.nowReading": "Lecture en cours : {section}",
  "reader.paused": "En pause",
  "reader.stopped": "Lecture arrêtée",
  "reader.finished": "Lecture terminée",
  "reader.speed": "Vitesse {rate}×",
  "reader.noVoice": "Votre appareil n’a pas de voix en {language}. Le texte reste affiché ici.",
  "reader.unsupported":
    "La lecture à voix haute n’est pas prise en charge par ce navigateur. Le texte reste affiché ici.",
  "reader.translated":
    "Traduit de l’original anglais. Demandez à votre équipe soignante si quelque chose n’est pas clair.",
  "reader.loading": "Chargement de la traduction…",
  "reader.translationMissing":
    "Cette traduction n’est pas encore disponible. Affichage de l’original anglais.",

  "voice.open": "Demandez à CuraLink",
  "voice.title": "CuraLink",
  "voice.viaVoiceOS": "Ouvert par VoiceOS",
  "voice.readHere": "Lire à voix haute ici",
  "voice.speakIn": "Parler en",
  "voice.subtitle": "Votre assistant santé",
  "voice.close": "Fermer l’assistant",
  "voice.mode": "Données de démonstration",
  "voice.stateReady": "Touchez le micro et parlez",
  "voice.stateListening": "À l’écoute…",
  "voice.stateProcessing": "Je m’en occupe…",
  "voice.stateTranscript": "Voici ce que j’ai entendu",
  "voice.stateTranscriptHelp": "Vérifiez, corrigez si besoin, puis continuez.",
  "voice.statePermission": "L’accès au micro est désactivé",
  "voice.statePermissionHelp":
    "Pour parler à CuraLink, autorisez l’accès au micro dans les réglages du site de votre navigateur, puis réessayez. Vous pouvez aussi écrire votre demande ci-dessous.",
  "voice.stateUnsupported":
    "La saisie vocale n’est pas disponible dans ce navigateur. Écrivez votre demande ci-dessous.",
  "voice.stateError": "Désolé, je n’ai pas compris",
  "voice.stateErrorHelp": "Réessayez ou écrivez votre demande.",
  "voice.error.network":
    "Chrome n’a pas pu joindre son service vocal. Vérifiez votre connexion Internet ou utilisez Google Chrome.",
  "voice.error.microphone":
    "Aucun micro n’est utilisable. Sur Mac : Réglages Système → Confidentialité et sécurité → Micro, activez votre navigateur, puis rechargez la page.",
  "voice.error.language":
    "Ce navigateur ne reconnaît pas le {language} parlé. Choisissez une autre langue sous « Parler en » ou écrivez votre demande.",
  "voice.error.no-speech": "Je n’ai rien entendu. Touchez le micro, puis parlez clairement.",
  "voice.error.failed": "La saisie vocale s’est arrêtée. Réessayez ou écrivez votre demande.",
  "voice.start": "Commencer l’écoute",
  "voice.stop": "Arrêter l’écoute",
  "voice.retry": "Réessayer",
  "voice.repeat": "Répéter la réponse",
  "voice.stopSpeaking": "Arrêter la lecture",
  "voice.continue": "Continuer",
  "voice.heardLabel": "Ce que j’ai entendu (modifiable)",
  "voice.typeLabel": "Écrivez votre demande",
  "voice.typePlaceholder": "p. ex. Lis mon résumé de sortie",
  "voice.send": "Envoyer",
  "voice.you": "Vous",
  "voice.assistant": "CuraLink",
  "voice.tryOne": "Essayez de dire",
  "voice.example1": "Explique mes consignes de sortie en pendjabi",
  "voice.example2": "Quand est mon prochain rendez-vous ?",
  "voice.example3": "Trouve un médecin qui parle français",
  "voice.example4": "Montre-moi mes documents médicaux",
  "voice.replyDocuments": "J’ai ouvert vos documents médicaux. Lequel voulez-vous ?",
  "voice.replyReadDocument": "Voici votre {document} en {language}. Voulez-vous que je le lise ?",
  "voice.replyRecommendations":
    "Je lis les recommandations de votre médecin, tirées de votre résumé de sortie, en {language}.",
  "voice.replyNextAppointment":
    "Votre prochaine demande de rendez-vous est avec {doctor} le {date} à {time}. Statut : {status}.",
  "voice.replyNoAppointment":
    "Vous n’avez aucune demande de rendez-vous. Voulez-vous trouver un médecin ?",
  "voice.replyBook":
    "J’ai ouvert les rendez-vous. Choisissez un médecin et un horaire, puis vérifiez les détails. Rien n’est réservé tant que vous ne confirmez pas.",
  "voice.replyFoundDoctors": "J’ai trouvé {count} médecin(s) qui parle(nt) {languages}.",
  "voice.replyNoDoctors":
    "Aucun médecin de l’annuaire ne parle encore {languages}. J’ai gardé le filtre pour que vous puissiez le modifier.",
  "voice.replySwitched": "C’est fait. CuraLink est maintenant en français.",
  "voice.checkinStart":
    "Faisons votre bilan quotidien. Dans cette démo, vos réponses sont transmises à votre équipe soignante. On commence ? Dites oui ou non.",
  "voice.checkinMedicine":
    "Avez-vous pris votre médicament du matin aujourd’hui ? Dites oui ou non.",
  "voice.checkinMissedNote":
    "Si vous avez oublié une dose, demandez conseil à votre pharmacien. Ne prenez pas deux doses à la fois.",
  "voice.checkinBreathing":
    "Comment est votre respiration par rapport à votre sortie de l’hôpital : pareille ou meilleure, ou plus essoufflée ?",
  "voice.checkinConfirm":
    "Voici votre bilan. Médicament du matin : {medicine}. Respiration : {breathing}. Je l’enregistre ? Dites oui ou non.",
  "voice.checkinNotSaved": "D’accord. Rien n’a été enregistré.",
  "voice.checkinRepeat": "Désolé, je n’ai pas compris.",
  "voice.replyBookDoctor":
    "Voici les disponibilités de {doctor}. Choisissez une heure, vérifiez les détails, puis confirmez. Rien n’est réservé avant votre confirmation.",
  "voice.replyAnswer": "Extrait de votre {document} : « {section} ».",
  "voice.replyNotCovered":
    "Vos documents ne répondent pas à cette question, je ne vais donc pas deviner. Demandez à votre pharmacien ou à votre équipe soignante. En cas d’urgence, appelez le 911.",
  "voice.replyReading": "Je lis votre {document} en {language}.",
  "voice.replyAllDoctors":
    "Voici les {count} médecins de l’annuaire. Vous pouvez les filtrer par langue.",
  "voice.replySpeaking":
    "D’accord, je vous écoute et je réponds en {language}. Les menus ne changent pas.",
  "voice.replyMedications": "Je lis vos consignes de médicaments en {language}.",
  "voice.replyEmergency":
    "Cela semble urgent. En cas de douleur thoracique, de grande difficulté à respirer ou de malaise, composez le 911 maintenant. CuraLink ne peut pas contacter les services d’urgence.",
  "voice.replyUnknown":
    "Je peux vous aider avec vos documents, vos médicaments, vos rendez-vous et la recherche d’un médecin. Essayez :",
  "voice.actionRead": "Commencer la lecture",
  "voice.actionOpen": "Ouvrir {document}",
  "voice.actionFindDoctor": "Trouver un médecin",
  "voice.actionAppointments": "Voir les rendez-vous",
  "voice.actionDoctors": "Voir les médecins",
  "voice.readAnswers": "Lire les réponses à voix haute",

  // Settings
  "nav.settings": "Paramètres",
  "settings.title": "Paramètres",
  "settings.intro":
    "Rendez CuraLink plus facile à voir, à lire et à utiliser. Les changements s’appliquent tout de suite et sont enregistrés sur cet appareil.",
  "settings.display": "Affichage",
  "settings.theme": "Thème de couleur",
  "settings.themeLight": "Clair",
  "settings.themeDark": "Sombre",
  "settings.themeSystem": "Comme mon appareil",
  "settings.textSize": "Taille du texte",
  "settings.textDefault": "Normale",
  "settings.textLarge": "Grande",
  "settings.textLarger": "Très grande",
  "settings.contrast": "Contraste",
  "settings.contrastHelp":
    "Le contraste élevé utilise un texte plus foncé et des bordures plus marquées.",
  "settings.contrastStandard": "Standard",
  "settings.contrastHigh": "Contraste élevé",
  "settings.reading": "Lecture et mouvement",
  "settings.spacing": "Espacement de lecture",
  "settings.spacingHelp": "Ajoute de l’espace entre les lettres, les mots et les lignes.",
  "settings.spacingStandard": "Standard",
  "settings.spacingWide": "Espacement plus large",
  "settings.motion": "Mouvement",
  "settings.motionHelp":
    "Réduire les animations désactive les effets animés, comme l’onde d’écoute.",
  "settings.motionSystem": "Comme mon appareil",
  "settings.motionReduce": "Réduire les animations",
  "settings.language": "Langue",
  "settings.languageHelp": "Les menus, boutons et messages s’affichent dans cette langue.",
  "settings.reset": "Rétablir les valeurs par défaut",
  "settings.saved": "Paramètre enregistré",
  "settings.resetDone": "Paramètres rétablis par défaut",
};
