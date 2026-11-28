// Medical documents integration boundary.
//
// Components never import document data directly. They receive what this service returns.
// Today it reads fictional, pre-translated documents from src/data/documents.ts.
// To connect a real backend or translation API, implement DocumentService and pass it to
// the patient experience instead of demoDocumentService.
import { medicalDocuments, type DocumentContent, type DocumentKind } from "../data/documents";

export type DocumentSummary = {
  id: string;
  kind: DocumentKind;
  issued: string;
  clinician: string;
  /** Title in the requested language (English when no translation exists). */
  title: string;
  availableLanguages: string[];
};

export type LoadedDocument = DocumentSummary & {
  /** The language the content is actually in. */
  language: string;
  content: DocumentContent;
  /** True when the patient asked for a language that isn't available and got English. */
  fellBack: boolean;
};

export interface DocumentService {
  list(language: string): Promise<DocumentSummary[]>;
  /** Load one document in the requested language, falling back to the English original. */
  load(id: string, language: string): Promise<LoadedDocument>;
}

const summarize = (doc: (typeof medicalDocuments)[number], language: string): DocumentSummary => ({
  id: doc.id,
  kind: doc.kind,
  issued: doc.issued,
  clinician: doc.clinician,
  title: (doc.content[language] ?? doc.content.en).title,
  availableLanguages: Object.keys(doc.content),
});

export const demoDocumentService: DocumentService = {
  async list(language) {
    return medicalDocuments.map((doc) => summarize(doc, language));
  },
  async load(id, language) {
    const doc = medicalDocuments.find((d) => d.id === id);
    if (!doc) throw new Error(`Unknown document: ${id}`);
    const content = doc.content[language];
    return {
      ...summarize(doc, language),
      language: content ? language : "en",
      content: content ?? doc.content.en,
      fellBack: !content,
    };
  },
};

/** The most recent document of a kind, e.g. the latest discharge summary. */
export async function latestDocument(
  service: DocumentService,
  kind: DocumentKind,
  language: string,
): Promise<DocumentSummary | undefined> {
  const docs = await service.list(language);
  return docs.filter((d) => d.kind === kind).sort((a, b) => b.issued.localeCompare(a.issued))[0];
}
