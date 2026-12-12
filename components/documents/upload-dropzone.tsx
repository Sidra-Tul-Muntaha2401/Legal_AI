"use client";
import { CheckCircle2, FileUp, Loader2 } from "lucide-react";
import { useRef, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorMessage, uploadDocument } from "@/lib/api";
import { cn, formatBytes } from "@/lib/utils";
import { DEFAULT_MAX_MB, validateFile } from "@/lib/validation";
import type { DocumentDetail } from "@/types/api";

export function UploadDropzone({ maxMb = DEFAULT_MAX_MB, onUploaded }: { maxMb?: number; onUploaded: (doc: DocumentDetail) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [stage, setStage] = useState<"uploading" | "reading" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<DocumentDetail | null>(null);

  function choose(f: File | undefined) {
    setDone(null);
    if (!f) return;
    const problem = validateFile(f, maxMb);
    setError(problem);
    setFile(problem ? null : f);
  }

  async function upload() {
    if (!file) return;
    setError(null);
    setStage("uploading");
    try {
      const doc = await uploadDocument(file, setStage);
      setDone(doc);
      setFile(null);
      onUploaded(doc);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setStage(null);
    }
  }

  const uploading = stage !== null;
  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-12 text-center transition-colors",
          dragging ? "border-ring bg-accent" : "border-border bg-card",
        )}
      >
        <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-accent text-primary">
          <FileUp className="size-6" aria-hidden />
        </div>
        <p className="font-medium">Drag and drop your document here</p>
        <p className="mt-1 text-sm text-muted-foreground">PDF, DOCX, or a photo (JPG/PNG) of one page, up to {maxMb} MB</p>
        <Button variant="outline" className="mt-4" onClick={() => input.current?.click()} disabled={uploading}>
          Choose file
        </Button>
        <input
          ref={input}
          type="file"
          accept=".pdf,.docx,.jpg,.jpeg,.png,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/jpeg,image/png"
          className="sr-only"
          aria-label="Choose a PDF, DOCX, JPG or PNG file"
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {error && <Alert variant="error" title="Cannot upload this file">{error}</Alert>}

      {file && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-xs text-muted-foreground">{formatBytes(file.size)}</p>
            {stage === "reading" && file.type.startsWith("image/") && <p className="mt-1 text-xs text-muted-foreground">Reading the photo with AI OCR. This can take up to a minute.</p>}
          </div>
          <Button onClick={upload} disabled={uploading}>
            {uploading ? (
              <>
                <Loader2 className="animate-spin" /> {stage === "reading" ? "Reading text…" : "Uploading…"}
              </>
            ) : (
              "Upload"
            )}
          </Button>
        </div>
      )}

      {done && (
        <Alert variant={done.processing_status === "no_text" ? "warning" : "success"} title={done.processing_status === "no_text" ? "Uploaded, but no text was found" : "Upload complete"}>
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="size-3.5" aria-hidden /> {done.filename}: {done.page_count} {done.file_type === "docx" ? "section(s)" : "page(s)"}, {done.text_chars.toLocaleString()} characters
            extracted.
          </span>
          {done.warning && <p className="mt-1">{done.warning}</p>}
        </Alert>
      )}
    </div>
  );
}
