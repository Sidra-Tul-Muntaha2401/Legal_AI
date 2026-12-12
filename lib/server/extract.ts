/** Text extraction: PDF (unpdf), DOCX (mammoth). Images are read later with the Groq vision model. Returns one string per page. */
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

import { AppError } from "./errors";

export type FileType = "pdf" | "docx" | "image";
const DOCX_CHARS_PER_PAGE = 3000; // DOCX has no fixed pages; split into pseudo-pages of about this size

export const MIME: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
};

const starts = (b: Uint8Array, sig: number[]) => sig.every((x, i) => b[i] === x);

/** Decide the file type from its content, and require the extension to agree. */
export function detectType(data: Uint8Array, filename: string): FileType {
  const ext = filename.includes(".") ? filename.split(".").pop()!.toLowerCase() : "";
  if (!(ext in MIME)) throw new AppError(415, "unsupported_type", "Only PDF, DOCX, JPG and PNG files are supported.");
  if (ext === "pdf" && starts(data, [0x25, 0x50, 0x44, 0x46, 0x2d])) return "pdf";
  if (ext === "docx" && starts(data, [0x50, 0x4b, 0x03, 0x04])) return "docx";
  if ((ext === "jpg" || ext === "jpeg") && starts(data, [0xff, 0xd8, 0xff])) return "image";
  if (ext === "png" && starts(data, [0x89, 0x50, 0x4e, 0x47])) return "image";
  throw new AppError(415, "content_mismatch", `This file does not look like a valid .${ext} file. It may be corrupted or renamed.`);
}

const clean = (t: string) => t.replace(/\x00/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

export async function extractPdf(data: Uint8Array, maxPages: number): Promise<string[]> {
  let pdf;
  try {
    pdf = await getDocumentProxy(new Uint8Array(data));
  } catch (e) {
    if (e instanceof Error && /password/i.test(e.name + e.message)) {
      throw new AppError(422, "encrypted_pdf", "This PDF is password-protected. Remove the password and upload it again.");
    }
    throw new AppError(422, "corrupted_file", "The PDF could not be opened. It may be corrupted.");
  }
  if (pdf.numPages > maxPages) throw new AppError(413, "too_many_pages", `This PDF has ${pdf.numPages} pages. The limit is ${maxPages} pages.`);
  try {
    const { text } = await extractText(pdf, { mergePages: false });
    return text.map(clean);
  } catch {
    throw new AppError(422, "extraction_failed", "Text could not be read from this PDF.");
  }
}

export async function extractDocx(data: Uint8Array): Promise<string[]> {
  let value: string;
  try {
    ({ value } = await mammoth.extractRawText({ buffer: Buffer.from(data) }));
  } catch {
    throw new AppError(422, "corrupted_file", "The DOCX file could not be opened. It may be corrupted.");
  }
  const pages: string[] = [];
  let cur = "";
  for (const block of value.split(/\n+/).map((b) => b.trim()).filter(Boolean)) {
    if (cur && cur.length + block.length > DOCX_CHARS_PER_PAGE) {
      pages.push(cur);
      cur = "";
    }
    cur = cur ? `${cur}\n${block}` : block;
  }
  if (cur) pages.push(cur);
  return pages.length ? pages.map(clean) : [""];
}
