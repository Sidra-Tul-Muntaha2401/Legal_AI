"use client";
import { Download, History } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { RiskBadge } from "@/components/risk-badge";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { RiskLevel } from "@/types/api";

export default function HistoryPage() {
  const { data, error, loading, reload } = useApi(() => api.analyses(), []);
  return (
    <>
      <PageHeader title="Analysis History" description="Every saved analysis. Open one to read it again or download its PDF report." />
      {loading && <LoadingBlock />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data?.length === 0 && (
        <EmptyState
          icon={History}
          title="No analyses yet"
          description="When you analyze a document, the result is saved here."
          action={
            <Button asChild>
              <Link href="/documents/upload">Analyze a document</Link>
            </Button>
          }
        />
      )}
      {data && data.length > 0 && (
        <Card className="divide-y divide-border">
          {data.map((a) => (
            <div key={a.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <Link href={`/analysis/${a.id}`} className="font-medium hover:underline">
                  {a.document_name}
                </Link>
                <p className="text-xs text-muted-foreground">
                  {a.document_type} · {formatDate(a.created_at)}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.summary}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(["HIGH", "MEDIUM", "LOW", "NEEDS_REVIEW"] as RiskLevel[]).map((l) =>
                  a.risk_counts[l] ? (
                    <span key={l} className="inline-flex items-center gap-1 text-xs">
                      <RiskBadge level={l} />×{a.risk_counts[l]}
                    </span>
                  ) : null,
                )}
                <Button asChild variant="outline" size="sm">
                  <a href={`/analysis/${a.id}/report`}>
                    <Download /> PDF
                  </a>
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}
