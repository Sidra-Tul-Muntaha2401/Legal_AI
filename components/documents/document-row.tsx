import { FileText, FileType2 } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatBytes, formatDate } from "@/lib/utils";
import type { DocumentSummary } from "@/types/api";

const STATUS = {
  extracted: ["default", "Ready to analyze"],
  analyzed: ["low", "Analyzed"],
  no_text: ["review", "No text (scanned?)"],
} as const;

export function DocumentRow({ doc, actions }: { doc: DocumentSummary; actions?: React.ReactNode }) {
  const [variant, label] = STATUS[doc.processing_status] ?? STATUS.extracted;
  const Icon = doc.file_type === "pdf" ? FileText : FileType2;
  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
          <Icon className="size-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <Link href={`/documents/${doc.id}`} className="block truncate font-medium hover:underline">
            {doc.filename}
          </Link>
          <p className="text-xs text-muted-foreground">
            {doc.file_type.toUpperCase()} · {formatBytes(doc.file_size)} · {doc.page_count} {doc.file_type === "pdf" ? "page(s)" : "section(s)"} · {formatDate(doc.upload_date)}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end">
        <Badge variant={variant}>{label}</Badge>
        {actions}
      </div>
    </div>
  );
}
