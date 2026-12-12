"use client";
import { ArrowRight, FileCheck2, FileStack, FileText, FileUp, MessagesSquare, Scale } from "lucide-react";
import Link from "next/link";

import { DocumentRow } from "@/components/documents/document-row";
import { PageHeader } from "@/components/page-header";
import { RiskBadge } from "@/components/risk-badge";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";

export default function DashboardPage() {
  const { data, error, loading, reload } = useApi(api.dashboard, []);

  return (
    <>
      <PageHeader
        title="Welcome to LegalSaathi AI"
        description="Upload a contract or agreement to see its key clauses, risks, obligations and dates, explained in English and Urdu."
        actions={
          <>
            <Button asChild>
              <Link href="/documents/upload">
                <FileUp /> Upload document
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/assistant">
                <Scale /> Start legal assistant
              </Link>
            </Button>
          </>
        }
      />

      {loading && <LoadingBlock />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: "Documents uploaded", value: data.total_documents, icon: FileStack },
              { label: "Documents analyzed", value: data.analyzed_documents, icon: FileCheck2 },
              { label: "Analyses run", value: data.total_analyses, icon: FileText },
              { label: "Chat messages", value: data.total_chat_messages, icon: MessagesSquare },
            ].map(({ label, value, icon: Icon }) => (
              <Card key={label} className="p-4">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">{label}</span>
                  <Icon className="size-4" aria-hidden />
                </div>
                <p className="mt-2 text-2xl font-semibold tabular-nums" data-testid={`stat-${label}`}>
                  {value}
                </p>
              </Card>
            ))}
          </div>

          {data.total_documents === 0 ? (
            <EmptyState
              icon={FileUp}
              title="No documents yet"
              description={`Upload your first ${data.supported_formats.join(" or ")} document (up to ${data.max_upload_size_mb} MB) to get started. Sample contracts are in the project's samples folder.`}
              action={
                <Button asChild>
                  <Link href="/documents/upload">Upload a document</Link>
                </Button>
              }
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-5">
              <Card className="lg:col-span-3">
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle>Recent documents</CardTitle>
                    <CardDescription>Your latest uploads</CardDescription>
                  </div>
                  <Button asChild variant="link" size="sm">
                    <Link href="/documents">
                      View all <ArrowRight />
                    </Link>
                  </Button>
                </CardHeader>
                <div className="divide-y divide-border border-t border-border">
                  {data.recent_documents.map((d) => (
                    <DocumentRow key={d.id} doc={d} />
                  ))}
                </div>
              </Card>

              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>Recent analyses and reports</CardTitle>
                  <CardDescription>Reopen a result or download its PDF report</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {data.recent_analyses.length === 0 && <p className="text-sm text-muted-foreground">No analyses yet. Open a document and click Analyze.</p>}
                  {data.recent_analyses.map((a) => (
                    <div key={a.id} className="rounded-md border border-border p-3">
                      <Link href={`/analysis/${a.id}`} className="block truncate text-sm font-medium hover:underline">
                        {a.document_name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {a.document_type} · {formatDate(a.created_at)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {a.risk_counts.HIGH > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs">
                            <RiskBadge level="HIGH" /> {a.risk_counts.HIGH}
                          </span>
                        )}
                        {a.risk_counts.MEDIUM > 0 && (
                          <span className="inline-flex items-center gap-1 text-xs">
                            <RiskBadge level="MEDIUM" /> {a.risk_counts.MEDIUM}
                          </span>
                        )}
                        <a href={`/analysis/${a.id}/report`} className="ml-auto text-xs font-medium text-primary hover:underline">
                          PDF report
                        </a>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          <p className="text-xs text-muted-foreground">Supported formats: {data.supported_formats.join(", ")} · up to {data.max_upload_size_mb} MB · photos are read with AI OCR · AI actions used today: {data.ai_used_today} of {data.daily_ai_limit}</p>
        </div>
      )}
    </>
  );
}
