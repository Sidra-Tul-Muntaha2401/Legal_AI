import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** Pick the requested language, falling back to the other one if it is empty. */
export function pick(b: { en: string; ur: string } | undefined, lang: "en" | "ur"): string {
  if (!b) return "";
  return (lang === "ur" ? b.ur || b.en : b.en || b.ur) ?? "";
}

/** True when most letters are Arabic-script (Urdu), so the text should be shown right-to-left. */
export function isUrduText(text: string): boolean {
  const urdu = (text.match(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g) || []).length;
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  return urdu > latin;
}
