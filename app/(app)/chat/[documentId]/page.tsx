"use client";
import Link from "next/link";
import { useParams } from "next/navigation";

import { DocumentChat } from "@/components/chat/document-chat";
import { PageHeader } from "@/components/page-header";
import { PrivacyNotice } from "@/components/privacy-notice";
import { ErrorState, LoadingBlock } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";

export default function DocumentChatPage() {
  const id = useParams<{ documentId: string }>().documentId;
  const doc = useApi(() => api.document(id), [id]);
  const history = useApi(() => api.chatHistory(id), [id]);

  if (doc.loading || history.loading) return <LoadingBlock rows={3} />;
  const err = doc.error || history.error;
  if (err || !doc.data || !history.data) return <ErrorState message={err ?? "Not found."} onRetry={() => (doc.reload(), history.reload())} />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Document chat"
        description={
          <>
            Questions about <Link href={`/documents/${id}`} className="font-medium text-foreground underline">{doc.data.filename}</Link>. Answers use only this document.
          </>
        }
       
      />
      {doc.data.processing_status === "no_text" ? (
        <Alert variant="warning" title="Chat is not available for this document">
          {doc.data.warning}
        </Alert>
      ) : (
        <div className="space-y-4">
          <PrivacyNotice compact />
          <DocumentChat documentId={id} initial={history.data} />
        </div>
      )}
    </div>
  );
}
