"use client";
import { BookOpen, FileCheck2, FileQuestion, Loader2, Send, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { OriginalText } from "@/components/analysis/original-text";
import { LangText } from "@/components/bilingual-text";
import { useLanguage } from "@/components/language-provider";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage } from "@/lib/api";
import { cn, isUrduText } from "@/lib/utils";
import type { ChatMessage } from "@/types/api";

export const SUGGESTIONS = [
  "What is this agreement about?",
  "What are my main responsibilities?",
  "Can the other party terminate this agreement?",
  "Explain the payment terms.",
  "What happens if I terminate the agreement early?",
  "Which clauses should I discuss with a lawyer?",
  "Are there any deadlines I should remember?",
];

function AssistantMessage({ m, documentId }: { m: ChatMessage; documentId: string }) {
  const d = m.details;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {d?.answer_found_in_document === false ? (
          <Badge variant="review">
            <FileQuestion className="size-3" /> Not found in the document
          </Badge>
        ) : (
          <Badge variant="low">
            <FileCheck2 className="size-3" /> Grounded in the document
          </Badge>
        )}
        {d?.suggest_lawyer && <Badge variant="medium">Discuss with a lawyer</Badge>}
      </div>
      <LangText text={m.message} lang={m.response_language} className="text-sm leading-relaxed" speak />
      {d && d.document_facts.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">From the document</p>
          {d.document_facts.map((f, i) => (
            <div key={i} className="space-y-1">
              <p dir={isUrduText(f.statement) ? "rtl" : "ltr"} className={cn("text-sm", isUrduText(f.statement) && "urdu")}>
                {f.statement}
                {f.clause && <span className="text-xs text-muted-foreground"> ({f.clause})</span>}
              </p>
              <OriginalText text={f.quote} page={f.page} verified={f.verified_in_document} documentId={documentId} />
            </div>
          ))}
        </div>
      )}
      {d?.general_explanation && (
        <div className="rounded-md border border-border p-3">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            <BookOpen className="size-3" aria-hidden /> General explanation (not from the document)
          </p>
          <LangText text={d.general_explanation} lang={m.response_language} className="text-sm" />
        </div>
      )}
    </div>
  );
}

export function DocumentChat({ documentId, initial }: { documentId: string; initial: ChatMessage[] }) {
  const { lang } = useLanguage();
  const [messages, setMessages] = useState(initial);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView?.({ behavior: "smooth" }); // block body: newer browsers return a Promise here, which React would treat as cleanup
  }, [messages, busy]);

  async function send(q: string) {
    q = q.trim();
    if (q.length < 2 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const pair = await api.askDocument(documentId, q, lang);
      setMessages((m) => [...m, ...pair]);
      setQuestion("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-4">
        {messages.length === 0 && (
          <div className="rounded-lg border border-dashed border-border bg-card p-6">
            <p className="font-medium">Ask anything about this document</p>
            <p className="mt-1 text-sm text-muted-foreground">Answers come from the document text, with quotes and page numbers. Try one of these:</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <Button key={s} variant="outline" size="sm" onClick={() => send(s)} disabled={busy}>
                  {s}
                </Button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) =>
          m.role === "user" ? (
            <div key={m.id} className="flex justify-end">
              <div className="flex max-w-[85%] items-start gap-2 rounded-lg bg-primary px-4 py-2.5 text-primary-foreground">
                <UserRound className="mt-0.5 size-4 shrink-0 opacity-70" aria-hidden />
                <LangText text={m.message} lang={isUrduText(m.message) ? "ur" : "en"} className="text-sm" />
              </div>
            </div>
          ) : (
            <div key={m.id} className="max-w-[95%] rounded-lg border border-border bg-card p-4">
              <AssistantMessage m={m} documentId={documentId} />
            </div>
          ),
        )}
        {busy && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Reading the document…
          </div>
        )}
        <div ref={end} />
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <form
        className="sticky bottom-0 flex items-end gap-2 rounded-lg border border-border bg-card p-2 shadow-sm"
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
      >
        <Textarea
          aria-label="Your question"
          rows={2}
          dir="auto"
          className="border-0"
          placeholder={lang === "ur" ? "اپنا سوال لکھیں… (answer in Urdu)" : "Ask a question about this document… (answer in English)"}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(question);
            }
          }}
        />
        <Button type="submit" size="icon" aria-label="Send" disabled={busy || question.trim().length < 2}>
          <Send />
        </Button>
      </form>
    </div>
  );
}
