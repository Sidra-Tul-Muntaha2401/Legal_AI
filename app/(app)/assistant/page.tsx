"use client";
import { ExternalLink, Loader2, Scale, Send, ShieldAlert } from "lucide-react";
import { useState } from "react";

import { LangText } from "@/components/bilingual-text";
import { useLanguage } from "@/components/language-provider";
import { PageHeader } from "@/components/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useApi } from "@/hooks/use-api";
import { api, errorMessage } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Lang, LegalAnswer } from "@/types/api";

const JURISDICTIONS = [
  ["auto", "Detect automatically"],
  ["federal", "Federal (Pakistan)"],
  ["ict", "Islamabad Capital Territory"],
  ["punjab", "Punjab"],
  ["sindh", "Sindh"],
  ["kpk", "Khyber Pakhtunkhwa"],
  ["balochistan", "Balochistan"],
] as const;

const EXAMPLES = ["What notice must a landlord give before asking a tenant to leave in Punjab?", "What should an employment contract in Pakistan usually include?", "How do I register a rent agreement?"];

function AnswerCard({ a, lang }: { a: LegalAnswer; lang: Lang }) {
  const r = a.result;
  return (
    <Card>
      <CardContent className="space-y-4 pt-5">
        <div>
          <p className="text-xs text-muted-foreground">{formatDate(a.created_at)}</p>
          <p className="font-medium" dir="auto">
            {a.question}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Badge>Jurisdiction: {r.jurisdiction}</Badge>
          <Badge variant="review">General information · not verified</Badge>
        </div>
        {r.jurisdiction_note && <LangText text={r.jurisdiction_note} lang={lang} className="text-sm text-muted-foreground" />}
        <LangText text={r.answer} lang={lang} className="text-sm leading-relaxed" />
        {r.laws_mentioned.length > 0 && (
          <div>
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Laws mentioned by the AI (unverified: check the official text)</p>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {r.laws_mentioned.map((l, i) => (
                <li key={i} dir="auto">
                  <span className="font-medium">{l.name}</span>
                  {l.note && <span className="text-muted-foreground">: {l.note}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {r.cannot_verify.length > 0 && (
          <Alert variant="warning" title="Could not be verified">
            <ul className={lang === "ur" ? "urdu list-disc pr-5" : "list-disc pl-5"} dir={lang === "ur" ? "rtl" : "ltr"}>
              {r.cannot_verify.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </Alert>
        )}
        {r.when_to_see_lawyer && (
          <div className="rounded-md bg-accent p-3">
            <p className="mb-1 text-xs font-medium uppercase tracking-wide text-primary">When to see a lawyer</p>
            <LangText text={r.when_to_see_lawyer} lang={lang} className="text-sm" />
          </div>
        )}
        <div>
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Official sources to check</p>
          <ul className="space-y-1 text-sm">
            {a.official_sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-primary hover:underline">
                  {s.name} <ExternalLink className="size-3" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">{a.disclaimer}</p>
      </CardContent>
    </Card>
  );
}

export default function AssistantPage() {
  const { lang } = useLanguage();
  const past = useApi(api.legalHistory, []);
  const [question, setQuestion] = useState("");
  const [jurisdiction, setJurisdiction] = useState("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ a: LegalAnswer; lang: Lang }[]>([]);

  async function ask(q: string) {
    q = q.trim();
    if (q.length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const a = await api.askLegal(q, lang, jurisdiction);
      setAnswers((x) => [{ a, lang }, ...x]);
      setQuestion("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const shownIds = new Set(answers.map((x) => x.a.id));
  const older = (past.data ?? []).filter((a) => !shownIds.has(a.id));

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Legal Assistant" description="General preliminary questions about Pakistani law (focus: Federal and Punjab). Not connected to any uploaded document." />

      <Alert variant="warning" title="General information only" className="mb-5">
        This assistant uses AI without a verified legal database. It may be wrong or out of date, and any law, section or amendment it mentions must be checked against official
        Pakistani sources. For questions about a specific document, use <b>Document chat</b> instead.
      </Alert>

      <Card className="mb-6">
        <CardContent className="space-y-3 pt-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label htmlFor="jurisdiction" className="text-sm font-medium">
              Jurisdiction
            </label>
            <select id="jurisdiction" value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)} className="h-9 rounded-md border border-border bg-card px-2 text-sm">
              {JURISDICTIONS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
          >
            <Textarea aria-label="Your legal question" rows={3} dir="auto" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={lang === "ur" ? "اپنا قانونی سوال لکھیں…" : "Type your legal question…"} />
            <Button type="submit" size="icon" aria-label="Ask" disabled={busy || question.trim().length < 2}>
              {busy ? <Loader2 className="animate-spin" /> : <Send />}
            </Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <Button key={e} variant="outline" size="sm" className="h-auto whitespace-normal py-1.5 text-left" disabled={busy} onClick={() => ask(e)}>
                {e}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Your question is sent to the Groq AI service. Answers are in {lang === "ur" ? "Urdu" : "English"}; switch with the language toggle.</p>
        </CardContent>
      </Card>

      {error && <Alert variant="error" className="mb-4">{error}</Alert>}
      {busy && (
        <p className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Thinking…
        </p>
      )}

      <div className="space-y-4">
        {answers.map(({ a, lang: l }) => (
          <AnswerCard key={a.id} a={a} lang={l} />
        ))}
        {older.length > 0 && <h2 className="pt-4 text-sm font-semibold text-muted-foreground">Earlier questions</h2>}
        {older.map((a) => (
          <AnswerCard key={a.id} a={a} lang={isUr(a) ? "ur" : "en"} />
        ))}
        {answers.length === 0 && older.length === 0 && !past.loading && (
          <div className="flex flex-col items-center py-10 text-center text-sm text-muted-foreground">
            <Scale className="mb-2 size-6" aria-hidden />
            Ask your first question above.
          </div>
        )}
        {past.error && (
          <p className="flex items-center gap-2 text-sm text-red-700">
            <ShieldAlert className="size-4" /> {past.error}
          </p>
        )}
      </div>
    </div>
  );
}

function isUr(a: LegalAnswer) {
  return /[؀-ۿ]/.test(a.result.answer);
}
