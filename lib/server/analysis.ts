/** Document analysis: send the text to the AI (in small chunks for the free tier), validate, check quotes, save. */
import { AnalysisResult, ChunkFindings, Synthesis } from "../schemas";
import { settings } from "./config";
import { AppError, notFound } from "./errors";
import { getDocument, requireText } from "./documents";
import { aiJson } from "./groq";
import * as P from "./prompts";
import { check, type Db, consumeAiQuota } from "./supabase";
import { chunkPages, normalizeDoc, quoteInText, withMarkers } from "./text";

type Row = { id: string; document_id: string; document_type: string; summary: string; model: string; created_at: string; result: AnalysisResult; documents?: { filename: string } | null };

const LEVELS = ["HIGH", "MEDIUM", "LOW", "NEEDS_REVIEW"] as const;

export function summaryOut(a: Row) {
  const risk_counts = Object.fromEntries(LEVELS.map((l) => [l, 0])) as Record<(typeof LEVELS)[number], number>;
  for (const r of a.result?.risks ?? []) risk_counts[r.level] += 1;
  return {
    id: a.id,
    document_id: a.document_id,
    document_name: a.documents?.filename ?? "",
    document_type: a.document_type,
    summary: a.summary,
    status: "completed",
    model: a.model,
    created_at: a.created_at,
    risk_counts,
  };
}
export const fullOut = (a: Row) => ({ ...summaryOut(a), result: a.result });

/** Mark which quotes really appear in the document and drop impossible page numbers. */
export function ground(result: AnalysisResult, pages: string[]): string[] {
  const norm = normalizeDoc(pages);
  let missing = 0;
  for (const item of [...result.clauses, ...result.risks]) {
    item.verified_in_document = quoteInText(item.original_text, norm);
    if (!item.verified_in_document && item.original_text) missing++;
  }
  for (const item of [...result.clauses, ...result.risks, ...result.obligations, ...result.important_dates]) {
    if (item.page && item.page > pages.length) item.page = null;
  }
  return missing
    ? [`${missing} quoted passage(s) could not be matched word-for-word with the extracted text. They are marked 'Check against original'. This is common with Urdu PDFs and photos; always compare with your document.`]
    : [];
}

export async function runAnalysis(pages: string[]): Promise<AnalysisResult> {
  const s = settings();
  const chunks = chunkPages(pages, s.chunkChars);
  if (chunks.length > s.maxChunks) {
    const total = pages.reduce((n, p) => n + p.length, 0);
    throw new AppError(413, "document_too_long", `This document is too long for the free plan (about ${total.toLocaleString()} characters; the limit is about ${(s.chunkChars * s.maxChunks).toLocaleString()}). Try uploading only the most important pages.`);
  }
  let result: AnalysisResult;
  const notes: string[] = [];
  if (chunks.length === 1) {
    result = await aiJson(P.ANALYSIS_SYSTEM, "Analyse this document:\n\n" + withMarkers(pages), AnalysisResult);
  } else {
    const merged = { clauses: [], risks: [], obligations: [], important_dates: [], lawyer_questions: [] } as Omit<AnalysisResult, "overview" | "assessment" | "processing_notes">;
    const summaries: string[] = [];
    for (const [i, [start, part]] of chunks.entries()) {
      const f = await aiJson(P.CHUNK_SYSTEM, `Part ${i + 1} of ${chunks.length}:\n\n` + withMarkers(part, start), ChunkFindings);
      merged.clauses.push(...f.clauses);
      merged.risks.push(...f.risks);
      merged.obligations.push(...f.obligations);
      merged.important_dates.push(...f.important_dates);
      merged.lawyer_questions.push(...f.lawyer_questions);
      summaries.push(`Part ${i + 1} (from page ${start}): ${f.part_summary}`);
    }
    const digest = {
      part_summaries: summaries,
      clauses: merged.clauses.map((c) => c.clause_name),
      risks: merged.risks.map((r) => ({ title: r.title, level: r.level })),
      obligations: merged.obligations.map((o) => o.description.en).slice(0, 40),
      dates: merged.important_dates.map((d) => d.date_text).slice(0, 40),
    };
    const syn = await aiJson(P.SYNTHESIS_SYSTEM, JSON.stringify(digest), Synthesis);
    const seen = new Set<string>();
    merged.lawyer_questions = merged.lawyer_questions.filter((q) => !seen.has(q.question.en.toLowerCase()) && seen.add(q.question.en.toLowerCase())).slice(0, 15);
    result = { ...merged, overview: syn.overview, assessment: syn.assessment, processing_notes: [] };
    notes.push(`This document was analysed in ${chunks.length} parts and the findings were combined.`);
  }
  result.processing_notes = [...notes, ...ground(result, pages)];
  return result;
}

export async function analyzeDocument(db: Db, userId: string, documentId: string) {
  const doc = await getDocument(db, documentId);
  const pages = requireText(doc);
  await consumeAiQuota(db);
  const result = await runAnalysis(pages);
  if (doc.file_type === "image") result.processing_notes.push("The text was read from a photo with AI OCR and may contain reading mistakes.");
  const row = check(
    await db
      .from("analyses")
      .insert({ user_id: userId, document_id: doc.id, document_type: result.overview.document_type.slice(0, 120), summary: result.overview.summary.en, result, model: settings().textModel })
      .select("*, documents(filename)")
      .single(),
    "Saving the analysis",
  );
  check(await db.from("documents").update({ processing_status: "analyzed" }).eq("id", doc.id), "Updating the document");
  return fullOut(row as Row);
}

export async function listAnalyses(db: Db, documentId?: string | null, limit = 200) {
  let q = db.from("analyses").select("*, documents(filename)").order("created_at", { ascending: false }).limit(limit);
  if (documentId) q = q.eq("document_id", documentId);
  return (check(await q, "Loading analyses") as Row[]).map(summaryOut);
}

export async function getAnalysis(db: Db, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound("Analysis");
  const row = check(await db.from("analyses").select("*, documents(filename)").eq("id", id).maybeSingle(), "Loading the analysis");
  if (!row) throw notFound("Analysis");
  return fullOut(row as Row);
}
