// Fictional medical documents for Margaret Wilson (demo patient), based on the existing
// discharge plan and medication screens. Clinical wording needs approval from the medical
// science teammate, and every translation needs review by a fluent speaker, before the demo.
//
// Section ids are shared across languages so the reader can switch language mid-document.

export type DocumentKind = "discharge" | "medication";

export type DocumentSection = { id: string; heading: string; body: string };

export type DocumentContent = { title: string; sections: DocumentSection[] };

export type MedicalDocument = {
  id: string;
  kind: DocumentKind;
  issued: string; // ISO date
  clinician: string;
  /** English is the original. Translations must be reviewed before real use (Tamil is a draft). */
  content: Partial<Record<string, DocumentContent>> & { en: DocumentContent };
};

export const medicalDocuments: MedicalDocument[] = [
  {
    id: "discharge-summary",
    kind: "discharge",
    issued: "2026-11-25",
    clinician: "Dr. Sarah Chen",
    content: {
      en: {
        title: "Discharge summary",
        sections: [
          {
            id: "reason",
            heading: "Why you were in hospital",
            body: "You were treated for heart failure. Your heart was not pumping as well as it should, so fluid built up in your body and made you short of breath.",
          },
          {
            id: "medicines",
            heading: "Your medicines",
            body: "Take furosemide 20 mg each morning to help your body remove extra fluid. Keep taking ramipril and bisoprolol once a day. Do not stop or change any medicine without talking to your care team.",
          },
          {
            id: "recommendations",
            heading: "Your doctor’s recommendations",
            body: "Weigh yourself every morning, after using the toilet and before breakfast, and write it down. Eat less salt. Walk a little every day and rest when you feel tired.",
          },
          {
            id: "warning-signs",
            heading: "Warning signs",
            body: "Contact your care team if you gain more than 1 kg in a day or 2 kg in a week, or if your ankles swell more. Call 911 for chest pain, severe breathlessness or fainting.",
          },
          {
            id: "follow-up",
            heading: "Your follow-up",
            body: "See a doctor about 7 days after you leave hospital. Bring this summary and all your medicines with you.",
          },
        ],
      },
      fr: {
        title: "Résumé de sortie",
        sections: [
          {
            id: "reason",
            heading: "Pourquoi vous étiez à l’hôpital",
            body: "Vous avez été soigné pour une insuffisance cardiaque. Votre cœur ne pompait pas aussi bien qu’il le devrait, alors du liquide s’est accumulé dans votre corps et vous a rendu essoufflé.",
          },
          {
            id: "medicines",
            heading: "Vos médicaments",
            body: "Prenez 20 mg de furosémide chaque matin pour aider votre corps à éliminer l’excès de liquide. Continuez à prendre le ramipril et le bisoprolol une fois par jour. N’arrêtez ni ne modifiez aucun médicament sans en parler à votre équipe soignante.",
          },
          {
            id: "recommendations",
            heading: "Les recommandations de votre médecin",
            body: "Pesez-vous chaque matin, après être allé aux toilettes et avant le déjeuner, et notez votre poids. Mangez moins salé. Marchez un peu chaque jour et reposez-vous quand vous êtes fatigué.",
          },
          {
            id: "warning-signs",
            heading: "Signes d’alerte",
            body: "Contactez votre équipe soignante si vous prenez plus de 1 kg en un jour ou 2 kg en une semaine, ou si vos chevilles enflent davantage. Composez le 911 en cas de douleur thoracique, d’essoufflement grave ou d’évanouissement.",
          },
          {
            id: "follow-up",
            heading: "Votre suivi",
            body: "Consultez un médecin environ 7 jours après votre sortie de l’hôpital. Apportez ce résumé et tous vos médicaments.",
          },
        ],
      },
      es: {
        title: "Resumen de alta",
        sections: [
          {
            id: "reason",
            heading: "Por qué estuvo en el hospital",
            body: "Recibió tratamiento por insuficiencia cardíaca. Su corazón no bombeaba tan bien como debería, así que se acumuló líquido en su cuerpo y le faltaba el aire.",
          },
          {
            id: "medicines",
            heading: "Sus medicamentos",
            body: "Tome 20 mg de furosemida cada mañana para ayudar a su cuerpo a eliminar el exceso de líquido. Siga tomando ramipril y bisoprolol una vez al día. No deje ni cambie ningún medicamento sin hablar con su equipo de atención.",
          },
          {
            id: "recommendations",
            heading: "Las recomendaciones de su médico",
            body: "Pésese cada mañana, después de ir al baño y antes de desayunar, y anote su peso. Coma con menos sal. Camine un poco cada día y descanse cuando se sienta cansado.",
          },
          {
            id: "warning-signs",
            heading: "Señales de alarma",
            body: "Comuníquese con su equipo de atención si aumenta más de 1 kg en un día o 2 kg en una semana, o si se le hinchan más los tobillos. Llame al 911 si tiene dolor en el pecho, mucha falta de aire o se desmaya.",
          },
          {
            id: "follow-up",
            heading: "Su seguimiento",
            body: "Vea a un médico unos 7 días después de salir del hospital. Lleve este resumen y todos sus medicamentos.",
          },
        ],
      },
      pa: {
        title: "ਛੁੱਟੀ ਸਾਰ",
        sections: [
          {
            id: "reason",
            heading: "ਤੁਸੀਂ ਹਸਪਤਾਲ ਵਿੱਚ ਕਿਉਂ ਸੀ",
            body: "ਤੁਹਾਡਾ ਦਿਲ ਦੀ ਕਮਜ਼ੋਰੀ (ਹਾਰਟ ਫੇਲੀਅਰ) ਲਈ ਇਲਾਜ ਕੀਤਾ ਗਿਆ। ਤੁਹਾਡਾ ਦਿਲ ਜਿੰਨਾ ਚਾਹੀਦਾ ਸੀ ਓਨਾ ਚੰਗਾ ਖੂਨ ਨਹੀਂ ਪੰਪ ਕਰ ਰਿਹਾ ਸੀ, ਇਸ ਲਈ ਸਰੀਰ ਵਿੱਚ ਪਾਣੀ ਇਕੱਠਾ ਹੋ ਗਿਆ ਅਤੇ ਸਾਹ ਚੜ੍ਹਨ ਲੱਗਾ।",
          },
          {
            id: "medicines",
            heading: "ਤੁਹਾਡੀਆਂ ਦਵਾਈਆਂ",
            body: "ਸਰੀਰ ਵਿੱਚੋਂ ਵਾਧੂ ਪਾਣੀ ਕੱਢਣ ਲਈ ਹਰ ਸਵੇਰ ਫ਼ਿਊਰੋਸੇਮਾਈਡ 20 mg ਲਓ। ਰੈਮੀਪ੍ਰਿਲ ਅਤੇ ਬਿਸੋਪ੍ਰੋਲੋਲ ਦਿਨ ਵਿੱਚ ਇੱਕ ਵਾਰ ਲੈਂਦੇ ਰਹੋ। ਆਪਣੀ ਦੇਖਭਾਲ ਟੀਮ ਨਾਲ ਗੱਲ ਕੀਤੇ ਬਿਨਾਂ ਕੋਈ ਦਵਾਈ ਬੰਦ ਨਾ ਕਰੋ ਅਤੇ ਨਾ ਬਦਲੋ।",
          },
          {
            id: "recommendations",
            heading: "ਤੁਹਾਡੇ ਡਾਕਟਰ ਦੀਆਂ ਸਿਫ਼ਾਰਸ਼ਾਂ",
            body: "ਹਰ ਸਵੇਰ, ਪਖਾਨੇ ਜਾਣ ਤੋਂ ਬਾਅਦ ਅਤੇ ਨਾਸ਼ਤੇ ਤੋਂ ਪਹਿਲਾਂ, ਆਪਣਾ ਭਾਰ ਤੋਲੋ ਅਤੇ ਲਿਖ ਲਓ। ਲੂਣ ਘੱਟ ਖਾਓ। ਹਰ ਰੋਜ਼ ਥੋੜ੍ਹਾ ਤੁਰੋ ਅਤੇ ਥਕਾਵਟ ਹੋਣ ’ਤੇ ਆਰਾਮ ਕਰੋ।",
          },
          {
            id: "warning-signs",
            heading: "ਖ਼ਤਰੇ ਦੇ ਸੰਕੇਤ",
            body: "ਜੇ ਇੱਕ ਦਿਨ ਵਿੱਚ 1 kg ਜਾਂ ਇੱਕ ਹਫ਼ਤੇ ਵਿੱਚ 2 kg ਤੋਂ ਵੱਧ ਭਾਰ ਵਧੇ, ਜਾਂ ਗਿੱਟਿਆਂ ਦੀ ਸੋਜ ਵਧੇ, ਤਾਂ ਆਪਣੀ ਦੇਖਭਾਲ ਟੀਮ ਨਾਲ ਸੰਪਰਕ ਕਰੋ। ਛਾਤੀ ਵਿੱਚ ਦਰਦ, ਸਾਹ ਦੀ ਗੰਭੀਰ ਤਕਲੀਫ਼ ਜਾਂ ਬੇਹੋਸ਼ੀ ਲਈ 911 ’ਤੇ ਕਾਲ ਕਰੋ।",
          },
          {
            id: "follow-up",
            heading: "ਤੁਹਾਡੀ ਫਾਲੋ-ਅੱਪ ਮੁਲਾਕਾਤ",
            body: "ਹਸਪਤਾਲ ਤੋਂ ਛੁੱਟੀ ਤੋਂ ਲਗਭਗ 7 ਦਿਨ ਬਾਅਦ ਡਾਕਟਰ ਨੂੰ ਮਿਲੋ। ਇਹ ਸਾਰ ਅਤੇ ਆਪਣੀਆਂ ਸਾਰੀਆਂ ਦਵਾਈਆਂ ਨਾਲ ਲੈ ਕੇ ਜਾਓ।",
          },
        ],
      },
      hi: {
        title: "डिस्चार्ज सारांश",
        sections: [
          {
            id: "reason",
            heading: "आप अस्पताल में क्यों थे",
            body: "आपका हार्ट फ़ेल्योर का इलाज किया गया। आपका दिल उतनी अच्छी तरह पंप नहीं कर रहा था जितना करना चाहिए, इसलिए शरीर में पानी जमा हो गया और साँस फूलने लगी।",
          },
          {
            id: "medicines",
            heading: "आपकी दवाइयाँ",
            body: "शरीर से अतिरिक्त पानी निकालने के लिए हर सुबह फ़्यूरोसेमाइड 20 mg लें। रैमिप्रिल और बिसोप्रोलोल दिन में एक बार लेते रहें। अपनी देखभाल टीम से बात किए बिना कोई दवा बंद न करें और न बदलें।",
          },
          {
            id: "recommendations",
            heading: "आपके डॉक्टर की सलाह",
            body: "हर सुबह, शौचालय जाने के बाद और नाश्ते से पहले, अपना वज़न लें और लिख लें। नमक कम खाएँ। हर दिन थोड़ा चलें और थकान होने पर आराम करें।",
          },
          {
            id: "warning-signs",
            heading: "चेतावनी के संकेत",
            body: "अगर एक दिन में 1 kg या एक हफ़्ते में 2 kg से ज़्यादा वज़न बढ़े, या टखनों की सूजन बढ़े, तो अपनी देखभाल टीम से संपर्क करें। सीने में दर्द, साँस की गंभीर तकलीफ़ या बेहोशी होने पर 911 पर कॉल करें।",
          },
          {
            id: "follow-up",
            heading: "आपका फ़ॉलो-अप",
            body: "अस्पताल से छुट्टी के लगभग 7 दिन बाद डॉक्टर से मिलें। यह सारांश और अपनी सभी दवाइयाँ साथ लाएँ।",
          },
        ],
      },
      // DRAFT: unreviewed Tamil translation. A fluent speaker and the clinician must approve it.
      ta: {
        title: "வெளியேற்றச் சுருக்கம்",
        sections: [
          {
            id: "reason",
            heading: "நீங்கள் ஏன் மருத்துவமனையில் இருந்தீர்கள்",
            body: "உங்களுக்கு இதயச் செயலிழப்புக்குச் சிகிச்சை அளிக்கப்பட்டது. உங்கள் இதயம் இரத்தத்தைத் தேவையான அளவு நன்றாக இறைக்கவில்லை. அதனால் உங்கள் உடலில் நீர் தேங்கி, உங்களுக்கு மூச்சுத் திணறல் ஏற்பட்டது.",
          },
          {
            id: "medicines",
            heading: "உங்கள் மருந்துகள்",
            body: "உடலில் உள்ள கூடுதல் நீரை வெளியேற்ற, ஒவ்வொரு காலையிலும் ஃபுரோசெமைடு 20 மி.கி. எடுத்துக்கொள்ளுங்கள். ராமிப்ரில் மற்றும் பிசோப்ரோலோல் மருந்துகளைத் தினமும் ஒரு முறை தொடர்ந்து எடுத்துக்கொள்ளுங்கள். உங்கள் சிகிச்சைக் குழுவிடம் பேசாமல் எந்த மருந்தையும் நிறுத்தவோ மாற்றவோ வேண்டாம்.",
          },
          {
            id: "recommendations",
            heading: "உங்கள் மருத்துவரின் பரிந்துரைகள்",
            body: "ஒவ்வொரு காலையிலும், கழிப்பறைக்குச் சென்ற பிறகு, காலை உணவுக்கு முன், உங்கள் எடையைப் பார்த்து எழுதி வையுங்கள். உப்பைக் குறைவாகச் சாப்பிடுங்கள். தினமும் சிறிது தூரம் நடங்கள். களைப்பாக உணரும்போது ஓய்வெடுங்கள்.",
          },
          {
            id: "warning-signs",
            heading: "எச்சரிக்கை அறிகுறிகள்",
            body: "ஒரே நாளில் 1 கிலோவுக்கு மேல் அல்லது ஒரு வாரத்தில் 2 கிலோவுக்கு மேல் எடை கூடினால், அல்லது கணுக்கால் வீக்கம் அதிகமானால், உங்கள் சிகிச்சைக் குழுவைத் தொடர்பு கொள்ளுங்கள். நெஞ்சு வலி, கடுமையான மூச்சுத் திணறல் அல்லது மயக்கம் ஏற்பட்டால் 911-ஐ அழையுங்கள்.",
          },
          {
            id: "follow-up",
            heading: "உங்கள் பின்தொடர் சந்திப்பு",
            body: "மருத்துவமனையிலிருந்து வெளியேறிய சுமார் 7 நாட்களில் ஒரு மருத்துவரைச் சந்தியுங்கள். இந்தச் சுருக்கத்தையும் உங்கள் எல்லா மருந்துகளையும் கொண்டு வாருங்கள்.",
          },
        ],
      },
    },
  },
  {
    id: "medication-instructions",
    kind: "medication",
    issued: "2026-11-25",
    clinician: "Dr. Sarah Chen",
    content: {
      en: {
        title: "Medication instructions",
        sections: [
          {
            id: "furosemide",
            heading: "Furosemide 20 mg",
            body: "One tablet each morning. It makes you pass more urine, so take it early in the day.",
          },
          {
            id: "ramipril",
            heading: "Ramipril 5 mg",
            body: "One tablet once a day. If you feel dizzy, stand up slowly.",
          },
          {
            id: "bisoprolol",
            heading: "Bisoprolol 2.5 mg",
            body: "One tablet once a day. Do not stop taking it suddenly.",
          },
          {
            id: "missed-dose",
            heading: "If you miss a dose",
            body: "Ask your pharmacist what to do. Never take two doses at once to catch up.",
          },
        ],
      },
      fr: {
        title: "Consignes de médicaments",
        sections: [
          {
            id: "furosemide",
            heading: "Furosémide 20 mg",
            body: "Un comprimé chaque matin. Il vous fait uriner davantage, alors prenez-le tôt dans la journée.",
          },
          {
            id: "ramipril",
            heading: "Ramipril 5 mg",
            body: "Un comprimé une fois par jour. Si vous avez des étourdissements, levez-vous lentement.",
          },
          {
            id: "bisoprolol",
            heading: "Bisoprolol 2,5 mg",
            body: "Un comprimé une fois par jour. N’arrêtez pas de le prendre brusquement.",
          },
          {
            id: "missed-dose",
            heading: "Si vous oubliez une dose",
            body: "Demandez à votre pharmacien quoi faire. Ne prenez jamais deux doses à la fois pour rattraper.",
          },
        ],
      },
      es: {
        title: "Instrucciones de medicamentos",
        sections: [
          {
            id: "furosemide",
            heading: "Furosemida 20 mg",
            body: "Una pastilla cada mañana. Le hace orinar más, así que tómela temprano.",
          },
          {
            id: "ramipril",
            heading: "Ramipril 5 mg",
            body: "Una pastilla una vez al día. Si se marea, levántese despacio.",
          },
          {
            id: "bisoprolol",
            heading: "Bisoprolol 2,5 mg",
            body: "Una pastilla una vez al día. No deje de tomarla de golpe.",
          },
          {
            id: "missed-dose",
            heading: "Si olvida una dosis",
            body: "Pregunte a su farmacéutico qué hacer. Nunca tome dos dosis juntas para compensar.",
          },
        ],
      },
      pa: {
        title: "ਦਵਾਈ ਹਦਾਇਤਾਂ",
        sections: [
          {
            id: "furosemide",
            heading: "ਫ਼ਿਊਰੋਸੇਮਾਈਡ 20 mg",
            body: "ਹਰ ਸਵੇਰ ਇੱਕ ਗੋਲੀ। ਇਸ ਨਾਲ ਪਿਸ਼ਾਬ ਵੱਧ ਆਉਂਦਾ ਹੈ, ਇਸ ਲਈ ਇਸਨੂੰ ਦਿਨ ਦੇ ਸ਼ੁਰੂ ਵਿੱਚ ਲਓ।",
          },
          {
            id: "ramipril",
            heading: "ਰੈਮੀਪ੍ਰਿਲ 5 mg",
            body: "ਦਿਨ ਵਿੱਚ ਇੱਕ ਵਾਰ ਇੱਕ ਗੋਲੀ। ਜੇ ਚੱਕਰ ਆਉਣ, ਤਾਂ ਹੌਲੀ-ਹੌਲੀ ਖੜ੍ਹੇ ਹੋਵੋ।",
          },
          {
            id: "bisoprolol",
            heading: "ਬਿਸੋਪ੍ਰੋਲੋਲ 2.5 mg",
            body: "ਦਿਨ ਵਿੱਚ ਇੱਕ ਵਾਰ ਇੱਕ ਗੋਲੀ। ਇਸਨੂੰ ਅਚਾਨਕ ਬੰਦ ਨਾ ਕਰੋ।",
          },
          {
            id: "missed-dose",
            heading: "ਜੇ ਖੁਰਾਕ ਛੁੱਟ ਜਾਵੇ",
            body: "ਆਪਣੇ ਫਾਰਮਾਸਿਸਟ ਨੂੰ ਪੁੱਛੋ ਕਿ ਕੀ ਕਰਨਾ ਹੈ। ਪੂਰਾ ਕਰਨ ਲਈ ਕਦੇ ਵੀ ਇੱਕੋ ਵਾਰ ਦੋ ਖੁਰਾਕਾਂ ਨਾ ਲਓ।",
          },
        ],
      },
      hi: {
        title: "दवा निर्देश",
        sections: [
          {
            id: "furosemide",
            heading: "फ़्यूरोसेमाइड 20 mg",
            body: "हर सुबह एक गोली। इससे पेशाब ज़्यादा आता है, इसलिए इसे दिन की शुरुआत में लें।",
          },
          {
            id: "ramipril",
            heading: "रैमिप्रिल 5 mg",
            body: "दिन में एक बार एक गोली। चक्कर आए तो धीरे-धीरे खड़े हों।",
          },
          {
            id: "bisoprolol",
            heading: "बिसोप्रोलोल 2.5 mg",
            body: "दिन में एक बार एक गोली। इसे अचानक बंद न करें।",
          },
          {
            id: "missed-dose",
            heading: "अगर खुराक छूट जाए",
            body: "अपने फ़ार्मासिस्ट से पूछें कि क्या करना है। कमी पूरी करने के लिए कभी भी एक साथ दो खुराक न लें।",
          },
        ],
      },
      // DRAFT: unreviewed Tamil translation. A fluent speaker and the clinician must approve it.
      ta: {
        title: "மருந்து வழிமுறைகள்",
        sections: [
          {
            id: "furosemide",
            heading: "ஃபுரோசெமைடு 20 மி.கி.",
            body: "ஒவ்வொரு காலையிலும் ஒரு மாத்திரை. இது அதிகமாகச் சிறுநீர் கழிக்கச் செய்யும். அதனால் நாளின் தொடக்கத்திலேயே எடுத்துக்கொள்ளுங்கள்.",
          },
          {
            id: "ramipril",
            heading: "ராமிப்ரில் 5 மி.கி.",
            body: "தினமும் ஒரு முறை ஒரு மாத்திரை. தலைசுற்றல் ஏற்பட்டால் மெதுவாக எழுந்து நில்லுங்கள்.",
          },
          {
            id: "bisoprolol",
            heading: "பிசோப்ரோலோல் 2.5 மி.கி.",
            body: "தினமும் ஒரு முறை ஒரு மாத்திரை. இதைத் திடீரென நிறுத்த வேண்டாம்.",
          },
          {
            id: "missed-dose",
            heading: "ஒரு வேளை மருந்தைத் தவறவிட்டால்",
            body: "என்ன செய்வது என்று உங்கள் மருந்தாளுநரிடம் கேளுங்கள். விட்டுப்போனதை ஈடுசெய்ய ஒரே நேரத்தில் இரண்டு வேளை மருந்தை ஒருபோதும் எடுக்க வேண்டாம்.",
          },
        ],
      },
    },
  },
];
