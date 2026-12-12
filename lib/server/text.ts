/** Helpers for page-marked document text, chunking and quote checking. */

export const withMarkers = (pages: string[], startPage = 1) =>
  pages.map((p, i) => (p.trim() ? `[Page ${i + startPage}]\n${p}` : "")).filter(Boolean).join("\n\n");

/** Group consecutive pages into chunks of at most maxChars. Returns [first page number, pages]. A single huge page is split. */
export function chunkPages(pages: string[], maxChars: number): [number, string[]][] {
  const chunks: [number, string[]][] = [];
  let cur: string[] = [];
  let start = 1;
  let size = 0;
  pages.forEach((page, i) => {
    const n = i + 1;
    if (page.length > maxChars) {
      if (cur.length) chunks.push([start, cur]);
      cur = [];
      size = 0;
      for (let k = 0; k < page.length; k += maxChars) chunks.push([n, [page.slice(k, k + maxChars)]]);
      return;
    }
    if (cur.length && size + page.length > maxChars) {
      chunks.push([start, cur]);
      cur = [];
      size = 0;
    }
    if (!cur.length) start = n;
    cur.push(page);
    size += page.length;
  });
  if (cur.length) chunks.push([start, cur]);
  return chunks;
}

// Drop spaces/punctuation: PDF extraction and OCR often add or lose them.
const norm = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

export const normalizeDoc = (pages: string[]) => norm(pages.join(" "));

/** True if the quote (or each "..."-separated piece of it) appears in the document. */
export function quoteInText(quote: string, normalizedDoc: string): boolean {
  const pieces = (quote || "").split(/\.{3}|…/).map(norm).filter((p) => p.length >= 8);
  return pieces.length > 0 && pieces.every((p) => normalizedDoc.includes(p.slice(0, 160)));
}

/** Pick the pages most related to the question (word overlap) when the whole document does not fit. Always includes page 1. */
export function relevantPages(pages: string[], question: string, maxChars: number): number[] {
  const words = [...new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [])];
  const score = (i: number) => words.reduce((n, w) => n + pages[i].toLowerCase().split(w).length - 1, 0);
  const order = pages.map((_, i) => i).sort((a, b) => score(b) - score(a) || a - b);
  const picked: number[] = [];
  let size = 0;
  for (const i of [0, ...order]) {
    if (picked.includes(i) || size + pages[i].length > maxChars) continue;
    picked.push(i);
    size += pages[i].length;
  }
  return picked.sort((a, b) => a - b);
}
