import { AlertTriangle, LocateFixed, Quote } from "lucide-react";
import Link from "next/link";

import { cn, isUrduText } from "@/lib/utils";

/** The clause exactly as written in the document, kept in its own language and direction. */
export function OriginalText({ text, page, verified, documentId }: { text: string; page: number | null; verified: boolean; documentId?: string }) {
  if (!text) return null;
  return (
    <figure className="rounded-md border-l-2 border-primary/40 bg-muted px-3 py-2">
      <figcaption className="mb-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Quote className="size-3" aria-hidden /> Original text{page ? ` · page ${page}` : ""}
        {!verified && (
          <span className="inline-flex items-center gap-1 text-amber-700" title="This quote could not be matched word-for-word with the extracted text.">
            <AlertTriangle className="size-3" aria-hidden /> Check against original
          </span>
        )}
        {documentId && (
          <Link
            href={`/documents/${documentId}?${new URLSearchParams({ q: text.slice(0, 400), ...(page ? { page: String(page) } : {}) })}`}
            className="ml-auto inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <LocateFixed className="size-3" aria-hidden /> Show in document
          </Link>
        )}
      </figcaption>
      <blockquote dir={isUrduText(text) ? "rtl" : "ltr"} className={cn("whitespace-pre-wrap text-sm leading-relaxed text-foreground/90", isUrduText(text) && "urdu")}>
        {text}
      </blockquote>
    </figure>
  );
}
