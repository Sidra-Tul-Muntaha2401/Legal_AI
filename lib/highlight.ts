/** Find a quote inside page text, tolerating different spacing and line breaks. Returns [start, end] or null. */
export function findQuote(text: string, quote: string): [number, number] | null {
  // Quotes may be shortened with "..."; use the longest piece.
  const piece = quote.split(/\.{3}|…/).map((p) => p.trim()).sort((a, b) => b.length - a.length)[0] ?? "";
  if (piece.length < 4) return null;
  const words = piece.split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const m = new RegExp(words.join("[\\s\\u200c\\u200f]*"), "iu").exec(text);
  return m ? [m.index, m.index + m[0].length] : null;
}
