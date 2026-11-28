// Voice and check-in scripts, keyed by language.
// Clinical wording must be approved by the medical science teammate, and every
// translation reviewed by a fluent speaker, before the demo.

/** Patient view: the four steps of the self check-in. */
export const checkInScript: Record<string, string[]> = {
  English: [
    "Hello Margaret. I am your automated CuraLink recovery assistant. With your permission, let’s check how you are feeling.",
    "Have you taken your morning medication? Select an answer below. If you missed a dose, ask your pharmacist for advice. Do not double up.",
    "How is your breathing compared with when you left hospital?",
    "Thank you. Your check-in is saved in this demo. For severe or sudden breathing difficulty, call 911.",
  ],
  French: [
    "Bonjour Margaret. Je suis votre assistant automatisé CuraLink. Avec votre permission, faisons le point sur votre rétablissement.",
    "Avez-vous pris vos médicaments ce matin ? En cas d’oubli, demandez conseil à votre pharmacien. Ne doublez pas la dose.",
    "Comment est votre respiration depuis votre sortie de l’hôpital ?",
    "Merci. Votre suivi est enregistré dans cette démonstration. En cas de difficulté respiratoire grave ou soudaine, composez le 911.",
  ],
  Hindi: [
    "नमस्ते मार्गरेट। मैं आपका स्वचालित CuraLink सहायक हूँ। आपकी अनुमति से, आपकी सेहत के बारे में बात करें।",
    "क्या आपने सुबह की दवा ली है? खुराक छूटने पर फार्मासिस्ट से सलाह लें। दोहरी खुराक न लें।",
    "अस्पताल से निकलने के बाद आपकी साँस कैसी है?",
    "धन्यवाद। यह जाँच डेमो में सहेजी गई है। अचानक या गंभीर साँस की तकलीफ होने पर 911 पर कॉल करें।",
  ],
};

/** Doctor view: the three lines of the simulated follow-up call. */
export const callScript: Record<string, string[]> = {
  English: [
    "Hello Margaret. I’m your automated CuraLink recovery assistant. May we do your recovery check-in?",
    "Let’s review your discharge plan. Your prescribed furosemide is 20 mg each morning. Have you taken today’s dose?",
    "You mentioned new shortness of breath. I’m flagging this for your care team. Severe or sudden symptoms? Call 911.",
  ],
  French: [
    "Bonjour. Je suis votre assistant automatisé CuraLink. Pouvons-nous faire votre suivi ?",
    "Votre ordonnance indique du furosémide, 20 mg chaque matin. Avez-vous pris votre dose ?",
    "Vous signalez un essoufflement. Votre équipe doit vous évaluer. En cas de symptômes graves, composez le 911.",
  ],
  Hindi: [
    "नमस्ते। मैं आपका स्वचालित CuraLink सहायक हूँ। क्या हम आपकी सेहत के बारे में बात कर सकते हैं?",
    "आपकी पर्ची में हर सुबह 20 मिलीग्राम फ्यूरोसेमाइड है। क्या आपने आज की खुराक ली है?",
    "आपने साँस लेने में तकलीफ बताई है। आपकी देखभाल टीम को सूचित करना ज़रूरी है। आपात स्थिति में 911 पर कॉल करें।",
  ],
};

/** Browser speech-synthesis locale for each script language. */
export const speechLocale = (language: string) =>
  language === "French" ? "fr-CA" : language === "Hindi" ? "hi-IN" : "en-CA";
