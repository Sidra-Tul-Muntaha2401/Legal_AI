import { ShieldCheck } from "lucide-react";

export function PrivacyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex gap-2.5 rounded-md border border-border bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">
      <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <p>
        <span className="font-medium text-foreground">Privacy: </span>
        Your file is stored in a private folder that only your account can open. When you upload a photo, click <b>Analyze</b>, ask a question in chat or use the legal
        assistant, the document text, image or question is sent to <b>Groq</b> (an AI service in the USA) for processing.{" "}
        {!compact && "Groq's own terms decide how it handles API data. Do not upload documents you are not allowed to share with a third-party AI service."}
      </p>
    </div>
  );
}
