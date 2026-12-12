"use client";
import { AlertTriangle, CalendarClock, FileText, HelpCircle, ListChecks, ScrollText } from "lucide-react";

import { ClauseExplainer } from "@/components/analysis/clause-explainer";
import { Expandable } from "@/components/analysis/expandable";
import { OriginalText } from "@/components/analysis/original-text";
import { BilingualText } from "@/components/bilingual-text";
import { useLanguage } from "@/components/language-provider";
import { RiskBadge } from "@/components/risk-badge";
import { EmptyState } from "@/components/states";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, pick } from "@/lib/utils";
import type { Analysis, Bilingual, RiskLevel } from "@/types/api";

const RISK_ORDER: RiskLevel[] = ["HIGH", "MEDIUM", "NEEDS_REVIEW", "LOW"];
const RISK_BORDER: Record<RiskLevel, string> = { HIGH: "border-l-red-500", MEDIUM: "border-l-amber-500", LOW: "border-l-emerald-500", NEEDS_REVIEW: "border-l-slate-400" };

function Labeled({ label, value }: { label: string; value: Bilingual }) {
  const { lang } = useLanguage();
  if (!pick(value, lang)) return null;
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <BilingualText value={value} className="text-sm leading-relaxed" speak />
    </div>
  );
}

function BiList({ items }: { items: Bilingual[] }) {
  const { lang } = useLanguage();
  return (
    <ul className="space-y-2">
      {items.map((b, i) => (
        <li key={i} className={cn("flex gap-2 text-sm", lang === "ur" && "flex-row-reverse")}>
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
          <BilingualText value={b} as="span" className="flex-1" />
        </li>
      ))}
    </ul>
  );
}

export function AnalysisView({ analysis }: { analysis: Analysis }) {
  const r = analysis.result;
  const o = r.overview;
  const risks = [...r.risks].sort((a, b) => RISK_ORDER.indexOf(a.level) - RISK_ORDER.indexOf(b.level));

  return (
    <div className="space-y-5">
      {r.processing_notes.map((n, i) => (
        <Alert key={i} variant="info">
          {n}
        </Alert>
      ))}

      <Tabs defaultValue="overview">
        <TabsList aria-label="Analysis sections">
          <TabsTrigger value="overview">
            <FileText className="size-4" /> Overview
          </TabsTrigger>
          <TabsTrigger value="clauses">
            <ScrollText className="size-4" /> Important Clauses <Badge variant="outline">{r.clauses.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="risks">
            <AlertTriangle className="size-4" /> Risk Analysis <Badge variant={analysis.risk_counts.HIGH ? "high" : "outline"}>{r.risks.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="obligations">
            <ListChecks className="size-4" /> Obligations <Badge variant="outline">{r.obligations.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="dates">
            <CalendarClock className="size-4" /> Important Dates <Badge variant="outline">{r.important_dates.length}</Badge>
          </TabsTrigger>
          <TabsTrigger value="questions">
            <HelpCircle className="size-4" /> Lawyer Questions
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <BilingualText value={o.summary} className="leading-relaxed" speak />
                <Labeled label="Purpose" value={o.purpose} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Document details</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-3 text-sm">
                  {[
                    ["Type", o.document_type],
                    ["Title", o.title],
                    ["Main subject", o.main_subject],
                  ].map(([k, v]) =>
                    v ? (
                      <div key={k}>
                        <dt className="text-xs text-muted-foreground">{k}</dt>
                        <dd dir="auto">{v}</dd>
                      </div>
                    ) : null,
                  )}
                  <div>
                    <dt className="text-xs text-muted-foreground">Parties</dt>
                    {o.parties.length === 0 && <dd>Not identified</dd>}
                    {o.parties.map((p, i) => (
                      <dd key={i} dir="auto">
                        {p.name} {p.role && <span className="text-muted-foreground">({p.role})</span>}
                      </dd>
                    ))}
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Overall assessment</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <BilingualText value={r.assessment.summary} className="leading-relaxed" speak />
              <div className="grid gap-5 md:grid-cols-2">
                {r.assessment.main_concerns.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold">Main concerns</h4>
                    <BiList items={r.assessment.main_concerns} />
                  </div>
                )}
                {r.assessment.important_obligations.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold">Important obligations</h4>
                    <BiList items={r.assessment.important_obligations} />
                  </div>
                )}
                {r.assessment.next_steps.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold">Suggested next steps</h4>
                    <BiList items={r.assessment.next_steps} />
                  </div>
                )}
                {r.assessment.clauses_needing_attention.length > 0 && (
                  <div>
                    <h4 className="mb-2 text-sm font-semibold">Clauses needing attention</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {r.assessment.clauses_needing_attention.map((c) => (
                        <Badge key={c} variant="outline" dir="auto">
                          {c}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="clauses" className="space-y-3">
          {r.clauses.length === 0 && <EmptyState icon={ScrollText} title="No clauses identified" description="The AI did not find recognisable clauses in the extracted text." />}
          {r.clauses.map((c, i) => (
            <Expandable
              key={i}
              header={
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium" dir="auto">
                      {c.clause_name}
                    </span>
                    <RiskBadge level={c.importance} />
                    {c.page && <span className="text-xs text-muted-foreground">Page {c.page}</span>}
                  </div>
                  <BilingualText value={c.explanation} className="mt-1.5 text-sm text-muted-foreground" />
                </>
              }
            >
              <OriginalText text={c.original_text} page={c.page} verified={c.verified_in_document} documentId={analysis.document_id} />
              <ClauseExplainer text={c.original_text} documentId={analysis.document_id} />
            </Expandable>
          ))}
        </TabsContent>

        <TabsContent value="risks" className="space-y-3">
          <p className="text-sm text-muted-foreground">A risk flag is not a legal judgment. It marks wording worth reading carefully or discussing with a lawyer.</p>
          {risks.length === 0 && <EmptyState icon={AlertTriangle} title="No risks flagged" description="The AI did not flag any terms. This does not mean the document is risk-free." />}
          {risks.map((k, i) => (
            <Expandable
              key={i}
              className={cn("border-l-4", RISK_BORDER[k.level])}
              header={
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <RiskBadge level={k.level} />
                    <span className="font-medium" dir="auto">
                      {k.title}
                    </span>
                    {k.page && <span className="text-xs text-muted-foreground">Page {k.page}</span>}
                  </div>
                  <BilingualText value={k.explanation} className="mt-1.5 text-sm text-muted-foreground" />
                </>
              }
            >
              <OriginalText text={k.original_text} page={k.page} verified={k.verified_in_document} documentId={analysis.document_id} />
              <Labeled label="Why it deserves attention" value={k.why_it_matters} />
              <Labeled label="Possible practical consequence" value={k.consequence} />
              <Labeled label="Question to ask a lawyer" value={k.lawyer_question} />
            </Expandable>
          ))}
        </TabsContent>

        <TabsContent value="obligations" className="space-y-3">
          {r.obligations.length === 0 && <EmptyState icon={ListChecks} title="No obligations identified" description="No specific duties were found in the extracted text." />}
          {r.obligations.map((ob, i) => (
            <Card key={i} className="p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge dir="auto">{ob.party}</Badge>
                {ob.deadline && (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground" dir="auto">
                    <CalendarClock className="size-3" aria-hidden /> {ob.deadline}
                  </span>
                )}
                {ob.page && <span className="text-xs text-muted-foreground">Page {ob.page}</span>}
              </div>
              <BilingualText value={ob.description} className="mt-2 text-sm" />
              {ob.condition && (
                <p className="mt-2 text-xs text-muted-foreground" dir="auto">
                  Condition: {ob.condition}
                </p>
              )}
              <div className="mt-2">
                <Labeled label="If this is not done" value={ob.consequence_of_non_compliance} />
              </div>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="dates">
          {r.important_dates.length === 0 && <EmptyState icon={CalendarClock} title="No dates identified" description="No dates, deadlines or notice periods were found." />}
          {r.important_dates.length > 0 && (
            <Card className="divide-y divide-border">
              {r.important_dates.map((d, i) => (
                <div key={i} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start">
                  <div className="sm:w-48 sm:shrink-0">
                    <p className="font-medium tabular-nums" dir="auto">
                      {d.date_text}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Badge variant="outline">{d.kind}</Badge>
                      {d.needs_review && <Badge variant="review">Needs review</Badge>}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <BilingualText value={d.label} className="text-sm font-medium" />
                    <BilingualText value={d.note} className="text-sm text-muted-foreground" />
                    {d.page && <p className="text-xs text-muted-foreground">Page {d.page}</p>}
                  </div>
                </div>
              ))}
            </Card>
          )}
        </TabsContent>

        <TabsContent value="questions">
          <Card>
            <CardHeader>
              <CardTitle>Questions to ask a qualified Pakistani lawyer</CardTitle>
            </CardHeader>
            <CardContent>
              {r.lawyer_questions.length === 0 && <p className="text-sm text-muted-foreground">No questions were generated.</p>}
              <ol className="space-y-3">
                {r.lawyer_questions.map((q, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-primary">{i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <BilingualText value={q.question} />
                      {q.related_to && <p className="text-xs text-muted-foreground">Related to: {q.related_to}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
