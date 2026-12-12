"use client";
import { useLanguage } from "@/components/language-provider";
import { SpeakButton } from "@/components/speak-button";
import { cn, pick } from "@/lib/utils";
import type { Bilingual, Lang } from "@/types/api";

/** Shows the explanation in the selected language with the right direction (Urdu is right-to-left). */
export function BilingualText({ value, className, as: Tag = "p", speak = false }: { value: Bilingual | undefined; className?: string; as?: "p" | "span" | "div"; speak?: boolean }) {
  const { lang } = useLanguage();
  const text = pick(value, lang);
  if (!text) return null;
  const isUrdu = lang === "ur" && !!value?.ur;
  const body = (
    <Tag dir={isUrdu ? "rtl" : "ltr"} lang={isUrdu ? "ur" : "en"} className={cn(isUrdu && "urdu", className)}>
      {text}
    </Tag>
  );
  if (!speak) return body;
  return (
    <div dir={isUrdu ? "rtl" : "ltr"}>
      {body}
      <SpeakButton text={text} lang={isUrdu ? "ur" : "en"} />
    </div>
  );
}

/** Plain text that is already in one language (e.g. a chat answer). */
export function LangText({ text, lang, className, speak = false }: { text: string; lang: Lang; className?: string; speak?: boolean }) {
  return (
    <div dir={lang === "ur" ? "rtl" : "ltr"}>
      <p lang={lang} className={cn(lang === "ur" && "urdu", "whitespace-pre-wrap", className)}>
        {text}
      </p>
      {speak && <SpeakButton text={text} lang={lang} />}
    </div>
  );
}
