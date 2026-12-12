"use client";
import { Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";

const STEPS = ["Sending document text to the AI…", "Identifying clauses and parties…", "Checking risks, obligations and dates…", "Writing English and Urdu explanations…", "Validating the result…"];

/** Runs the AI analysis and opens the result. Analysis of a long document can take a minute or more. */
export function AnalyzeButton({ documentId, disabled, label = "Analyze document" }: { documentId: string; disabled?: boolean; label?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 6000);
    return () => clearInterval(t);
  }, [busy]);

  async function run() {
    setBusy(true);
    setStep(0);
    setError(null);
    try {
      const a = await api.analyze(documentId);
      router.push(`/analysis/${a.id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button size="lg" onClick={run} disabled={disabled || busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
        {busy ? "Analyzing…" : label}
      </Button>
      {busy && (
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {STEPS[step]} Short documents take under a minute. Long documents are read in parts and can take a few minutes on the free plan.
        </p>
      )}
      {error && <Alert variant="error" title="Analysis failed. Nothing was saved.">{error}</Alert>}
    </div>
  );
}
