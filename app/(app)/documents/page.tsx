"use client";
import { BarChart3, FileUp, FolderOpen, MessagesSquare } from "lucide-react";
import Link from "next/link";

import { DeleteDocumentButton } from "@/components/documents/delete-button";
import { DocumentRow } from "@/components/documents/document-row";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState, LoadingBlock } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";

export default function DocumentsPage() {
  const { data, error, loading, reload, setData } = useApi(api.documents, []);

  return (
    <>
      <PageHeader
        title="My Documents"
        description="Your documents, stored privately in your account. Deleting a document also deletes its file, analyses and chat history."
        actions={
          <Button asChild>
            <Link href="/documents/upload">
              <FileUp /> Upload
            </Link>
          </Button>
        }
      />
      {loading && <LoadingBlock />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data && data.length === 0 && (
        <EmptyState
          icon={FolderOpen}
          title="Your document library is empty"
          description="Uploaded PDF and DOCX files will appear here."
          action={
            <Button asChild>
              <Link href="/documents/upload">Upload a document</Link>
            </Button>
          }
        />
      )}
      {data && data.length > 0 && (
        <Card className="divide-y divide-border">
          {data.map((d) => (
            <DocumentRow
              key={d.id}
              doc={d}
              actions={
                <>
                  {d.latest_analysis_id && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/analysis/${d.latest_analysis_id}`}>
                        <BarChart3 /> Analysis
                      </Link>
                    </Button>
                  )}
                  {d.processing_status !== "no_text" && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/chat/${d.id}`}>
                        <MessagesSquare /> Chat
                      </Link>
                    </Button>
                  )}
                  <DeleteDocumentButton id={d.id} onDeleted={() => setData(data.filter((x) => x.id !== d.id))} />
                </>
              }
            />
          ))}
        </Card>
      )}
    </>
  );
}
