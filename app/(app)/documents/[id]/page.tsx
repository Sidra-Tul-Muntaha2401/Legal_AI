"use client";
import { BarChart3, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { AnalyzeButton } from "@/components/documents/analyze-button";
import { DeleteDocumentButton } from "@/components/documents/delete-button";
import { PageHeader } from "@/components/page-header";
import { PrivacyNotice } from "@/components/privacy-notice";
import { RiskBadge } from "@/components/risk-badge";
import { ErrorState, LoadingBlock } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { findQuote } from "@/lib/highlight";
import { formatBytes, formatDate } from "@/lib/utils";

/** One page of extracted text, with the linked quote highlighted. */
function PageText({ text, quote }: { text: string; quote: string | null }) {
  const hit = quote ? findQuote(text, quote) : null;
  if (!hit) return <>{text || "(no text)"}</>;
  return (
    <>
      {text.slice(0, hit[0])}
      <mark id="highlight" className="rounded bg-yellow-200 px-0.5 ring-2 ring-yellow-400">
        {text.slice(hit[0], hit[1])}
      </mark>
      {text.slice(hit[1])}
    </>
  );
}

export default function DocumentDetailPage() {
  const id = useParams<{ id: string }>().id;
  const search = useSearchParams();
  const quote = search.get("q");
  const quotePage = Number(search.get("page")) || null;
  const router = useRouter();
  const doc = useApi(() => api.document(id), [id]);
  const analyses = useApi(() => api.analyses(id), [id]);

  const loaded = !!doc.data;
  useEffect(() => {
    if (!loaded || !quote) return;
    const el = document.getElementById("highlight") ?? document.getElementById(`page-${quotePage}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [loaded, quote, quotePage]);

  if (doc.loading) return <LoadingBlock rows={4} />;
  if (doc.error || !doc.data) return <ErrorState message={doc.error ?? "Document not found."} onRetry={doc.reload} />;
  const d = doc.data;
  const noText = d.processing_status === "no_text";
  const quoteFound = !!quote && d.pages.some((p) => findQuote(p.text, quote));

  return (
    <>
      <PageHeader
        title={d.filename}
        description={`${d.file_type.toUpperCase()} · ${formatBytes(d.file_size)} · ${d.page_count} ${d.file_type === "docx" ? "section(s)" : "page(s)"} · uploaded ${formatDate(d.upload_date)}`}
        actions={
          <>
            {!noText && (
              <Button asChild variant="outline">
                <Link href={`/chat/${d.id}`}>
                  <MessagesSquare /> Ask about this document
                </Link>
              </Button>
            )}
            <DeleteDocumentButton id={d.id} size="default" onDeleted={() => router.push("/documents")} />
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {noText ? (
            <Alert variant="warning" title="This document cannot be analysed">
              {d.warning}
            </Alert>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>AI analysis</CardTitle>
                <CardDescription>Clauses, risks, obligations, dates and lawyer questions in English and Urdu.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <PrivacyNotice compact />
                <AnalyzeButton documentId={d.id} label={analyses.data?.length ? "Run a new analysis" : "Analyze document"} />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Extracted text</CardTitle>
              <CardDescription>This is exactly what the AI reads. If it looks wrong or empty, the analysis will be unreliable.</CardDescription>
            </CardHeader>
            {quote && (
              <div className="px-6 pb-2">
                <Alert variant={quoteFound ? "info" : "warning"}>
                  {quoteFound
                    ? "The linked original wording is highlighted in yellow below."
                    : `The exact wording could not be found in the extracted text${quotePage ? `; showing page ${quotePage}` : ""}. Compare with your document.`}
                </Alert>
              </div>
            )}
            <CardContent className="max-h-[32rem] space-y-4 overflow-y-auto">
              {d.pages.map((p) => (
                <section key={p.page} id={`page-${p.page}`} className={!quoteFound && quotePage === p.page ? "rounded-md ring-2 ring-yellow-400" : undefined}>
                  <p className="mb-1 text-xs font-medium text-muted-foreground">
                    {d.file_type === "docx" ? "Section" : "Page"} {p.page}
                  </p>
                  <pre dir="auto" className="whitespace-pre-wrap rounded-md bg-muted p-3 font-sans text-sm leading-relaxed">
                    <PageText text={p.text} quote={quote} />
                  </pre>
                </section>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Previous analyses</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analyses.loading && <LoadingBlock rows={1} />}
            {analyses.error && <p className="text-sm text-red-700">{analyses.error}</p>}
            {analyses.data?.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
            {analyses.data?.map((a) => (
              <Link key={a.id} href={`/analysis/${a.id}`} className="flex items-center gap-2 rounded-md border border-border p-3 text-sm hover:bg-muted">
                <BarChart3 className="size-4 text-primary" aria-hidden />
                <span className="flex-1">{formatDate(a.created_at)}</span>
                {a.risk_counts.HIGH > 0 && <RiskBadge level="HIGH" />}
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
