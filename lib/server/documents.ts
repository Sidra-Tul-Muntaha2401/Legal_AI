/** Register uploaded files (extract text / OCR), list, read and delete documents. */
import { BUCKET } from "../supabase-config";
import { settings } from "./config";
import { AppError, notFound } from "./errors";
import { detectType, extractDocx, extractPdf, type FileType } from "./extract";
import { ocrImage } from "./groq";
import { check, type Db, consumeAiQuota } from "./supabase";

const MIN_TEXT_CHARS = 20;
export const NO_TEXT_PDF =
  "No readable text was found in this PDF. It is probably a scan. Take a clear photo or screenshot of each page and upload them as JPG or PNG, so the text can be read with OCR.";
export const NO_TEXT_IMAGE = "No readable text was found in this image. Try a sharper, well-lit photo taken straight on.";
export const OCR_NOTE =
  "Text was read from the image by AI (OCR). OCR of Urdu Nastaliq script is often inaccurate: compare the extracted text with your document before relying on it.";

export type DocRow = {
  id: string;
  filename: string;
  file_type: FileType;
  file_size: number;
  storage_path: string;
  page_count: number;
  pages: string[];
  text_chars: number;
  processing_status: "extracted" | "no_text" | "analyzed";
  warning: string | null;
  created_at: string;
  analyses?: { id: string; created_at: string }[];
};

const SUMMARY_COLS = "id, filename, file_type, file_size, page_count, text_chars, processing_status, created_at, analyses(id, created_at)";

export function summaryOut(d: Omit<DocRow, "pages" | "storage_path" | "warning">) {
  const analyses = [...(d.analyses ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
  return {
    id: d.id,
    filename: d.filename,
    file_type: d.file_type,
    file_size: d.file_size,
    page_count: d.page_count,
    upload_date: d.created_at,
    processing_status: d.processing_status,
    text_chars: d.text_chars,
    analysis_count: analyses.length,
    latest_analysis_id: analyses[0]?.id ?? null,
  };
}

export const detailOut = (d: DocRow) => ({
  ...summaryOut(d),
  pages: d.pages.map((text, i) => ({ page: i + 1, text })),
  warning: d.warning,
});

export async function listDocuments(db: Db, limit = 200) {
  const rows = check(await db.from("documents").select(SUMMARY_COLS).order("created_at", { ascending: false }).limit(limit), "Loading documents");
  return (rows as unknown as DocRow[]).map(summaryOut);
}

export async function getDocument(db: Db, id: string): Promise<DocRow> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound("Document");
  const row = check(await db.from("documents").select("*, analyses(id, created_at)").eq("id", id).maybeSingle(), "Loading the document");
  if (!row) throw notFound("Document");
  return row as DocRow;
}

export function requireText(d: DocRow): string[] {
  if (d.processing_status === "no_text") throw new AppError(422, "no_text", d.warning || NO_TEXT_PDF);
  return d.pages;
}

/** The browser uploaded the file straight to Supabase Storage (avoids Vercel's 4.5 MB request limit); now read it and save a document row. */
export async function registerUpload(db: Db, userId: string, storagePath: string, rawName: string) {
  const s = settings();
  const filename = rawName.replace(/\\/g, "/").split("/").pop()!.slice(0, 200) || "document";
  if (!storagePath.startsWith(`${userId}/`) || storagePath.includes("..")) throw new AppError(403, "forbidden", "This file does not belong to you.");
  const removeFile = () => db.storage.from(BUCKET).remove([storagePath]);

  try {
    const dl = await db.storage.from(BUCKET).download(storagePath);
    if (dl.error || !dl.data) throw new AppError(404, "upload_missing", "The uploaded file was not found. Please upload it again.");
    const data = new Uint8Array(await dl.data.arrayBuffer());
    if (!data.length) throw new AppError(400, "empty_file", "The file is empty.");
    if (data.length > s.maxUploadMb * 1024 * 1024) throw new AppError(413, "file_too_large", `The file is larger than ${s.maxUploadMb} MB.`);

    const fileType = detectType(data, filename);
    let pages: string[];
    let warning: string | null = null;
    if (fileType === "pdf") pages = await extractPdf(data, s.maxPages);
    else if (fileType === "docx") pages = await extractDocx(data);
    else {
      await consumeAiQuota(db);
      const signed = await db.storage.from(BUCKET).createSignedUrl(storagePath, 600);
      if (signed.error || !signed.data) throw new AppError(500, "storage_error", "Could not prepare the image for reading.");
      pages = [await ocrImage(signed.data.signedUrl)];
      warning = OCR_NOTE;
    }
    const textChars = pages.reduce((n, p) => n + p.length, 0);
    const status = textChars >= MIN_TEXT_CHARS ? "extracted" : "no_text";
    if (status === "no_text") warning = fileType === "image" ? NO_TEXT_IMAGE : NO_TEXT_PDF;

    const row = check(
      await db
        .from("documents")
        .insert({ user_id: userId, filename, file_type: fileType, file_size: data.length, storage_path: storagePath, page_count: pages.length, pages, text_chars: textChars, processing_status: status, warning })
        .select("*")
        .single(),
      "Saving the document",
    );
    return detailOut(row as DocRow);
  } catch (e) {
    await removeFile(); // never leave an orphan file behind
    throw e;
  }
}

/** Delete removes the stored file and the database rows (analyses and chat cascade). */
export async function deleteDocument(db: Db, id: string) {
  const doc = await getDocument(db, id);
  const rm = await db.storage.from(BUCKET).remove([doc.storage_path]);
  if (rm.error) throw new AppError(500, "storage_error", "The file could not be deleted from storage. Please try again.");
  check(await db.from("documents").delete().eq("id", id), "Deleting the document");
}
