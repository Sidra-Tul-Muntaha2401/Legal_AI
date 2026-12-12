"use client";
import { CheckCircle2, XCircle } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { PrivacyNotice } from "@/components/privacy-notice";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";

function Row({ ok, label, detail }: { ok: boolean; label: string; detail: React.ReactNode }) {
  return (
    <div className="flex gap-3 text-sm">
      {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden /> : <XCircle className="mt-0.5 size-4 shrink-0 text-red-600" aria-hidden />}
      <div>
        <p className="font-medium">{label}</p>
        <div className="text-muted-foreground">{detail}</div>
      </div>
    </div>
  );
}

export default function AboutPage() {
  const health = useApi(api.health, []);
  const h = health.data;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Settings / About" description="Configuration status, privacy and the legal disclaimer." />

      <Card id="setup">
        <CardHeader>
          <CardTitle>Configuration status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Row ok={!health.error && !health.loading} label="Server" detail={health.error ?? "Connected"} />
          <Row
            ok={!!h?.db_configured}
            label="Supabase (database, file storage and sign-in)"
            detail={h?.db_configured ? "Configured." : <>Not configured. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (README step 2).</>}
          />
          <Row
            ok={!!h?.ai_configured}
            label="Groq API key"
            detail={
              h?.ai_configured ? (
                <>
                  Configured. Text model: <code>{h.model}</code>, photo reading (OCR): <code>{h.vision_model}</code>. Each account can use {h.daily_ai_limit} AI actions per day.
                </>
              ) : (
                <>
                  Not configured. Create a free key at console.groq.com/keys and set it as <code>GROQ_API_KEY</code> (README step 3).
                </>
              )
            }
          />
          <p className="text-xs text-muted-foreground">Settings live in <code>.env.local</code> (on your computer) or in Vercel&apos;s environment variables, never in the browser, so the Groq key is never exposed to the web page.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Legal disclaimer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed">
          <p>
            LegalSaathi AI provides <b>preliminary legal information and document assistance</b>. It does not provide legal advice or formal legal representation, and it is not a
            substitute for a qualified Pakistani lawyer.
          </p>
          <p>Risk flags are prompts to read carefully, not legal judgments. The app does not say whether a clause is legal, valid or enforceable, and it cannot guarantee any outcome.</p>
          <p>The general legal assistant has no verified legal database. Laws, section numbers and amendments it mentions must be checked on official sources such as pakistancode.gov.pk and punjabcode.punjab.gov.pk.</p>
          <p dir="rtl" lang="ur" className="urdu">
            لیگل ساتھی اے آئی صرف ابتدائی قانونی معلومات دیتا ہے۔ یہ قانونی مشورہ نہیں ہے اور کسی مستند پاکستانی وکیل کا متبادل نہیں۔ کوئی بھی فیصلہ کرنے سے پہلے وکیل سے مشورہ کریں۔
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Privacy and security</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-relaxed">
          <PrivacyNotice />
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Files are stored in a private Supabase Storage bucket; the database only lets each signed-in account see its own documents, analyses and chats.</li>
            <li>Deleting a document removes its file, analyses and chat history.</li>
            <li>Sign-in is by a one-time email link; there are no passwords to leak.</li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Current limitations</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Photos are read by an AI vision model (one page per photo). Urdu Nastaliq OCR is often inaccurate; scanned PDFs must be uploaded as photos.</li>
            <li>Some Urdu PDFs (for example from InPage) do not contain readable text.</li>
            <li>The free Groq plan allows only a few thousand words per minute, so long documents are analysed slowly in parts; the limit is about 36,000 characters.</li>
            <li>Urdu voice playback uses your device&apos;s voices; some computers have no Urdu voice.</li>
            <li>AI answers can be incomplete or wrong. Quotes that do not match the document are marked “Check against original”.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
