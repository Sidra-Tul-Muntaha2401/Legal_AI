/** What the AI must return. Every AI response is validated against these schemas before it is saved or shown. */
import { z } from "zod";

const str = z.preprocess((v) => (v == null ? "" : typeof v === "string" ? v.trim() : String(v)), z.string());
const level = <T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) =>
  z.preprocess((v) => {
    const s = String(v ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
    return (values as readonly string[]).includes(s) ? s : fallback;
  }, z.enum(values));
const page = z.preprocess((v) => {
  const n = Number.parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}, z.number().int().nullable());
const list = <T extends z.ZodType>(item: T) => z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(item));
// Set by the server after checking the quote, never trusted from the AI.
const verified = z.boolean().default(false);

export const Bilingual = z.preprocess((v) => (typeof v === "string" ? { en: v, ur: "" } : (v ?? {})), z.object({ en: str, ur: str }));
export type Bilingual = z.infer<typeof Bilingual>;

const DATE_KINDS = ["start", "end", "renewal", "payment", "notice", "deadline", "other"] as const;

export const Clause = z.object({
  clause_name: str,
  category: str.default("other"),
  original_text: str,
  explanation: Bilingual,
  importance: level(["HIGH", "MEDIUM", "LOW"] as const, "MEDIUM"),
  page,
  verified_in_document: verified,
});
export const Risk = z.object({
  title: str,
  level: level(["HIGH", "MEDIUM", "LOW", "NEEDS_REVIEW"] as const, "NEEDS_REVIEW"),
  original_text: str,
  explanation: Bilingual,
  why_it_matters: Bilingual,
  consequence: Bilingual,
  lawyer_question: Bilingual,
  page,
  verified_in_document: verified,
});
export const Obligation = z.object({
  party: str,
  description: Bilingual,
  deadline: str,
  condition: str,
  consequence_of_non_compliance: Bilingual,
  page,
});
export const ImportantDate = z.object({
  label: Bilingual,
  date_text: str,
  date_iso: z.preprocess((v) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null), z.string().nullable()),
  kind: z.preprocess((v) => {
    const s = String(v ?? "").trim().toLowerCase();
    return (DATE_KINDS as readonly string[]).includes(s) ? s : "other";
  }, z.enum(DATE_KINDS)),
  needs_review: z.preprocess((v) => v === true || v === "true", z.boolean()),
  note: Bilingual,
  page,
});
export const LawyerQuestion = z.object({ question: Bilingual, related_to: str });

export const Overview = z.object({
  document_type: str,
  title: str,
  purpose: Bilingual,
  parties: list(z.object({ name: str, role: str })),
  main_subject: str,
  summary: Bilingual,
});
export const Assessment = z.object({
  summary: Bilingual,
  main_concerns: list(Bilingual),
  important_obligations: list(Bilingual),
  clauses_needing_attention: list(str),
  next_steps: list(Bilingual),
});

const findings = {
  clauses: list(Clause),
  risks: list(Risk),
  obligations: list(Obligation),
  important_dates: list(ImportantDate),
  lawyer_questions: list(LawyerQuestion),
};

export const AnalysisResult = z.object({
  overview: Overview,
  ...findings,
  assessment: Assessment,
  processing_notes: list(str),
});
export type AnalysisResult = z.infer<typeof AnalysisResult>;

/** One part of a long document; overview and assessment come from a final pass. */
export const ChunkFindings = z.object({ ...findings, part_summary: str });
export const Synthesis = z.object({ overview: Overview, assessment: Assessment });

export const DocumentAnswer = z.object({
  answer: str.pipe(z.string().min(1)),
  answer_found_in_document: z.preprocess((v) => v === true || v === "true", z.boolean()),
  document_facts: list(z.object({ statement: str, quote: str, page, clause: str, verified_in_document: verified })),
  general_explanation: str,
  suggest_lawyer: z.preprocess((v) => v === true || v === "true", z.boolean()),
});
export type DocumentAnswer = z.infer<typeof DocumentAnswer>;

export const LegalAnswer = z.object({
  answer: str.pipe(z.string().min(1)),
  jurisdiction: str.transform((s) => s || "Pakistan (general)"),
  jurisdiction_note: str,
  laws_mentioned: list(z.object({ name: str, note: str })),
  cannot_verify: list(str),
  when_to_see_lawyer: str,
});
export type LegalAnswer = z.infer<typeof LegalAnswer>;

export const ClauseExplanation = z.object({ plain_explanation: str.pipe(z.string().min(1)), key_points: list(str), watch_out_for: list(str) });

// ---- request bodies (validated at the API boundary) ----
const question = z.string().trim().min(2, "Please type a question.").max(2000, "The question is too long (max 2000 characters).");
const language = z.enum(["en", "ur"]).default("en");
export const DocumentChatRequest = z.object({ question, language });
export const LegalQuestionRequest = z.object({
  question,
  language,
  jurisdiction: z.enum(["auto", "federal", "punjab", "sindh", "kpk", "balochistan", "ict"]).default("auto"),
});
export const ClauseExplainRequest = z.object({ text: z.string().trim().min(5).max(6000), language, document_id: z.string().uuid().optional() });
export const RegisterUploadRequest = z.object({
  storage_path: z.string().min(3).max(300),
  filename: z.string().min(1).max(300),
});
