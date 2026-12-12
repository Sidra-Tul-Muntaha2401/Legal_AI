"use client";
import { Loader2, Wand2 } from "lucide-react";
import { useState } from "react";

import { LangText } from "@/components/bilingual-text";
import { useLanguage } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";
import type { ClauseExplanation, Lang } from "@/types/api";

/** On-demand deeper explanation of one clause, in the currently selected language. */
export function ClauseExplainer({ text, documentId }: { text: string; documentId: string }) {
  const { lang } = useLanguage();
  const [result, setResult] = useState<{ lang: Lang; data: ClauseExplanation } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      setResult({ lang, data: await api.explainClause(text, lang, documentId) });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button variant="outline" size="sm" onClick={run} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Wand2 />} Explain in more detail ({lang === "ur" ? "Urdu" : "English"})
      </Button>
      {error && <p className="text-sm text-red-700">{error}</p>}
      {result && (
        <div className="rounded-md bg-accent p-3 text-sm" dir={result.lang === "ur" ? "rtl" : "ltr"}>
          <LangText text={result.data.plain_explanation} lang={result.lang} />
          {result.data.key_points.length > 0 && (
            <ul className={result.lang === "ur" ? "urdu mt-2 list-disc pr-5" : "mt-2 list-disc pl-5"}>
              {result.data.key_points.map((k, i) => (
                <li key={i}>{k}</li>
              ))}
            </ul>
          )}
          {result.data.watch_out_for.length > 0 && (
            <ul className={result.lang === "ur" ? "urdu mt-2 list-disc pr-5 text-amber-900" : "mt-2 list-disc pl-5 text-amber-900"}>
              {result.data.watch_out_for.map((k, i) => (
                <li key={i}>{k}</li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted-foreground" dir="ltr">
            AI-generated explanation. Not legal advice.
          </p>
        </div>
      )}
    </div>
  );
}
