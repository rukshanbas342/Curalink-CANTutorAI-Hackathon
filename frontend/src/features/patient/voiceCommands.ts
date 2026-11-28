// Carries out Voice OS intents inside the patient app and writes the reply.
//
// Safety rules enforced here:
// - Navigation and reading are done straight away (easy to undo, nothing is changed).
// - Booking only OPENS the appointment flow. The patient must review and press Confirm.
// - Nothing claims success for an integration that isn't connected.
// - Urgent symptoms always get the 911 message, whatever else was asked.
import { translate } from "../../i18n/I18nProvider";
import { translateReply } from "../../lib/voice-os/translateReply";
import {
  hasPreparedReplies,
  isVoiceLanguage,
  translateVoice,
  voiceLanguageName,
  voiceLocale,
  type VoiceLanguage,
} from "../../i18n/voiceLanguages";
import { formatList, languageName, type InterfaceLanguage } from "../../i18n/languages";
import { formatAppointment, nextAppointment, type Appointment } from "../../lib/appointmentService";
import { directory, findDoctorByName, searchDoctors } from "../../lib/doctorDirectory";
import { latestDocument, type DocumentService } from "../../lib/documentService";
import type { CheckinState } from "../../lib/voice-os/checkin";
import type { VoiceAction, VoiceIntent, VoiceReply } from "../../lib/voice-os/types";
import { statusLabel } from "./labels";
import type { AppointmentTab, DocumentRequest, PatientView } from "./navigation";

export type PatientVoiceApi = {
  /** Interface language: menus and doctor search. */
  language: InterfaceLanguage;
  /** Language the patient is speaking: replies and requested documents. */
  speaking: VoiceLanguage;
  setLanguage: (language: InterfaceLanguage) => void;
  /** Change the language spoken with the assistant only. */
  setSpeaking: (language: VoiceLanguage) => void;
  navigate: (view: PatientView, tab?: AppointmentTab) => void;
  openDocument: (request: Omit<DocumentRequest, "nonce">) => void;
  /** Return the documents page to its list. */
  closeDocument: () => void;
  /** Id of the document open in the reader, if any. */
  currentDocumentId?: string;
  setSpokenLanguages: (codes: string[]) => void;
  /** Open a doctor's available times. The patient still picks a time and confirms. */
  openBooking: (doctorId: string) => void;
  appointments: Appointment[];
  documents: DocumentService;
  /** The voice check-in in progress, if any. */
  checkin: { get: () => CheckinState | null; set: (state: CheckinState | null) => void };
  /** Morning medicine already recorded today. */
  taken: boolean;
  onMedication: () => void;
  onCheckIn: (concern: boolean) => void;
  onSubmitted: () => void;
  /** Close the assistant (focus returns to the Voice OS button). */
  close: () => void;
};

export function createVoiceExecutor(api: PatientVoiceApi) {
  /**
   * quiet: build the reply in `language` without changing anything in the app. Used to
   * re-translate earlier answers when the patient switches language.
   */
  async function run(
    intent: VoiceIntent,
    { language, quiet = false }: { language?: VoiceLanguage; quiet?: boolean } = {},
  ): Promise<VoiceReply> {
    const noop = () => {};
    const fx = quiet
      ? {
          setLanguage: noop,
          setSpeaking: noop,
          navigate: noop,
          openDocument: noop,
          closeDocument: noop,
          setSpokenLanguages: noop,
          openBooking: noop,
        }
      : api;
    let lang = language ?? api.speaking;
    const t = () => translateVoice(lang);
    const reply = (
      text: string,
      actions?: VoiceAction[],
      tone?: VoiceReply["tone"],
      silent?: boolean,
    ): VoiceReply => ({
      text,
      silent,
      actions,
      tone,
      language: lang,
      locale: voiceLocale(lang),
    });
    const action = (id: string, label: string, run: () => void): VoiceAction => ({
      id,
      label,
      onSelect: () => {
        run();
        api.close();
      },
    });
    const listOf = (codes: string[], type: "conjunction" | "disjunction") =>
      formatList(
        codes.map((c) => languageName(c, lang)),
        voiceLocale(lang),
        type,
      );

    switch (intent.type) {
      case "start_checkin":
        if (!quiet) api.checkin.set({ step: "consent" });
        return reply(t()("voice.checkinStart"));

      case "checkin_answer": {
        const state = api.checkin.get();
        if (!state) return reply(t()("voice.replyUnknown"));
        const set = (next: CheckinState | null) => !quiet && api.checkin.set(next);
        const notSaved = () => {
          set(null);
          return reply(t()("voice.checkinNotSaved"));
        };
        const answer = intent.answer;
        const breathingQuestion = t()("voice.checkinBreathing");
        if (answer === "cancel") return notSaved();
        if (state.step === "consent") {
          if (answer === "yes") {
            set({ step: "medicine" });
            return reply(t()("voice.checkinMedicine"));
          }
          if (answer === "no") return notSaved();
        } else if (state.step === "medicine") {
          if (answer === "yes") {
            set({ step: "breathing", medicine: "took" });
            return reply(breathingQuestion);
          }
          if (answer === "no" || answer === "unsure") {
            set({ step: "breathing", medicine: "missed" });
            return reply(`${t()("voice.checkinMissedNote")} ${breathingQuestion}`);
          }
        } else if (state.step === "breathing") {
          if (answer === "same" || answer === "worse") {
            const next: CheckinState = { ...state, step: "confirm", breathing: answer };
            set(next);
            return reply(
              t()("voice.checkinConfirm", {
                medicine: t()(next.medicine === "took" ? "checkin.took" : "checkin.missed"),
                breathing: t()(answer === "worse" ? "checkin.worse" : "checkin.same"),
              }),
            );
          }
        } else if (state.step === "confirm") {
          if (answer === "yes") {
            if (!quiet) {
              if (state.medicine === "took" && !api.taken) api.onMedication();
              api.onCheckIn(state.breathing === "worse");
              api.onSubmitted();
            }
            set(null);
            return state.breathing === "worse"
              ? reply(`${t()("checkin.flagged")} ${t()("checkin.emergency")}`, [], "urgent")
              : reply(t()("checkin.complete"));
          }
          if (answer === "no") return notSaved();
        }
        // Not understood: ask the same question again.
        const again = {
          consent: t()("voice.checkinStart"),
          medicine: t()("voice.checkinMedicine"),
          breathing: breathingQuestion,
          confirm: t()("voice.checkinConfirm", {
            medicine: t()(state.medicine === "took" ? "checkin.took" : "checkin.missed"),
            breathing: t()(state.breathing === "worse" ? "checkin.worse" : "checkin.same"),
          }),
        }[state.step];
        return reply(`${t()("voice.checkinRepeat")} ${again}`);
      }

      case "emergency":
        return reply(t()("voice.replyEmergency"), [], "urgent");

      case "switch_language":
        fx.setLanguage(intent.language);
        lang = intent.language;
        return reply(t()("voice.replySwitched"));

      case "set_speaking_language":
        if (!isVoiceLanguage(intent.language)) return reply(t()("voice.replyUnknown"));
        fx.setSpeaking(intent.language);
        if (!quiet) lang = intent.language; // re-translations keep the language asked for
        return reply(t()("voice.replySpeaking", { language: voiceLanguageName(intent.language) }));

      case "not_covered":
        return reply(t()("voice.replyNotCovered"), [
          action("documents", t()("nav.documents"), () => api.navigate("documents")),
        ]);

      case "open_documents": {
        fx.navigate("documents");
        fx.closeDocument();
        const docs = await api.documents.list(lang);
        return reply(
          t()("voice.replyDocuments"),
          docs.map((d) =>
            action(`open-${d.id}`, t()("voice.actionOpen", { document: d.title }), () =>
              api.openDocument({
                id: d.id,
                language: d.availableLanguages.includes(lang) ? lang : "en",
              }),
            ),
          ),
        );
      }

      case "read_document": {
        const summary =
          intent.document === "current" && api.currentDocumentId
            ? (await api.documents.list(lang)).find((d) => d.id === api.currentDocumentId)
            : await latestDocument(
                api.documents,
                intent.document === "medication" ? "medication" : "discharge",
                lang,
              );
        if (!summary) return reply(t()("docs.loadError"));
        const requested = intent.language ?? lang;
        const docLanguage = summary.availableLanguages.includes(requested) ? requested : "en";
        // A section other than the doctor's recommendations answers a question: read just that.
        const answering = !!intent.section && intent.section !== "recommendations";
        const request = {
          id: summary.id,
          language: docLanguage,
          section: intent.section,
          onlySection: answering,
        };
        // Do what was asked: open the document and start reading it aloud, with the panel closed
        // so the patient can follow along. The reply stays in the conversation.
        fx.navigate("documents");
        fx.openDocument({ ...request, autoplay: true });
        if (!quiet) api.close();
        const docTitle =
          (await api.documents.list(lang)).find((d) => d.id === summary.id)?.title ?? summary.title;
        const languageLabel = languageName(requested, lang);
        const heading = answering
          ? (await api.documents.load(summary.id, docLanguage)).content.sections.find(
              (sec) => sec.id === intent.section,
            )?.heading
          : undefined;
        const text = heading
          ? t()("voice.replyAnswer", { section: heading, document: docTitle })
          : intent.section
            ? t()("voice.replyRecommendations", { language: languageLabel })
            : summary.kind === "medication"
              ? t()("voice.replyMedications", { language: languageLabel })
              : t()("voice.replyReading", { document: docTitle, language: languageLabel });
        return reply(
          text,
          [
            action("read", t()("voice.actionRead"), () =>
              api.openDocument({ ...request, autoplay: true }),
            ),
          ],
          undefined,
          true,
        );
      }

      case "next_appointment": {
        const next = nextAppointment(api.appointments);
        if (!next)
          return reply(t()("voice.replyNoAppointment"), [
            action("find", t()("voice.actionFindDoctor"), () =>
              api.navigate("appointments", "find"),
            ),
          ]);
        const when = formatAppointment(next, voiceLocale(lang));
        return reply(
          t()("voice.replyNextAppointment", {
            doctor: next.clinician,
            date: when.date,
            time: when.time,
            status: statusLabel(t(), next.status),
          }),
          [
            action("appointments", t()("voice.actionAppointments"), () =>
              api.navigate("appointments", "mine"),
            ),
          ],
        );
      }

      case "book_follow_up": {
        // Opens the flow only. The patient chooses a slot and presses Confirm themselves.
        fx.navigate("appointments", "find");
        const doctor = findDoctorByName(intent.doctor);
        if (doctor) {
          fx.openBooking(doctor.id);
          if (!quiet) api.close();
          return reply(t()("voice.replyBookDoctor", { doctor: doctor.name }));
        }
        return reply(t()("voice.replyBook"), [
          action("find", t()("voice.actionFindDoctor"), () => api.navigate("appointments", "find")),
        ]);
      }

      case "find_doctor": {
        if (intent.languages.length) fx.setSpokenLanguages(intent.languages);
        fx.navigate("appointments", "find");
        if (!intent.languages.length)
          return reply(t()("voice.replyAllDoctors", { count: directory.length }), [
            action("doctors", t()("voice.actionDoctors"), () =>
              api.navigate("appointments", "find"),
            ),
          ]);
        const matches = searchDoctors(
          directory,
          { text: "", specialties: [], languages: intent.languages },
          {
            t: translate(api.language),
            nameOf: (c) => languageName(c, api.language),
            uiLanguage: api.language,
          },
        );
        return reply(
          matches.length
            ? t()("voice.replyFoundDoctors", {
                count: matches.length,
                languages: listOf(intent.languages, "disjunction"),
              })
            : t()("voice.replyNoDoctors", { languages: listOf(intent.languages, "disjunction") }),
          [
            action("doctors", t()("voice.actionDoctors"), () =>
              api.navigate("appointments", "find"),
            ),
          ],
        );
      }

      default:
        return reply(t()("voice.replyUnknown"), [
          action("documents", t()("nav.documents"), () => api.navigate("documents")),
          action("find", t()("voice.actionFindDoctor"), () => api.navigate("appointments", "find")),
          action("appointments", t()("voice.actionAppointments"), () =>
            api.navigate("appointments", "mine"),
          ),
        ]);
    }
  }

  /** Replies in languages without prepared strings (e.g. Mandarin) are translated by OpenAI. */
  const localize = async (reply: VoiceReply): Promise<VoiceReply> =>
    hasPreparedReplies(reply.language) ? reply : translateReply(reply);

  const withRetranslate = (intent: VoiceIntent, reply: VoiceReply): VoiceReply =>
    intent.type === "switch_language" ||
    intent.type === "start_checkin" ||
    intent.type === "checkin_answer"
      ? reply
      : {
          ...reply,
          retranslate: async (language) =>
            isVoiceLanguage(language)
              ? localize(await run(intent, { language, quiet: true }))
              : reply,
        };

  type Options = { language?: VoiceLanguage };

  /** The reply only, when the VoiceOS app already carried the request out. */
  const describe = async (
    intent: VoiceIntent,
    { language }: Options = {},
  ): Promise<VoiceReply> => ({
    ...withRetranslate(intent, await localize(await run(intent, { language, quiet: true }))),
    // The Mac app reads documents and the emergency message itself; other replies are spoken here.
    silent: intent.type === "read_document" || intent.type === "emergency",
  });

  const execute = async function execute(
    intent: VoiceIntent,
    { language }: Options = {},
  ): Promise<VoiceReply> {
    const reply = await localize(await run(intent, { language }));
    // "CuraLink is now in French" describes a past change, so it stays as said.
    return withRetranslate(intent, reply);
  };
  return Object.assign(execute, { describe });
}
