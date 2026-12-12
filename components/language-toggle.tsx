"use client";
import { Languages } from "lucide-react";

import { useLanguage } from "@/components/language-provider";
import { cn } from "@/lib/utils";

export function LanguageToggle({ className }: { className?: string }) {
  const { lang, setLang } = useLanguage();
  return (
    <div role="group" aria-label="Explanation language" className={cn("inline-flex items-center rounded-md border border-border bg-card p-0.5 text-sm", className)}>
      <Languages className="mx-1.5 size-4 text-muted-foreground" aria-hidden />
      {(["en", "ur"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => setLang(l)}
          className={cn("cursor-pointer rounded px-2.5 py-1 font-medium transition-colors", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {l === "en" ? "English" : <span className="font-urdu">اردو</span>}
        </button>
      ))}
    </div>
  );
}
