"use client";
import Link from "next/link";

import { useApi } from "@/hooks/use-api";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

/** Small indicator: server reachable? AI key configured? */
export function AiStatus() {
  const { data, error, loading } = useApi(api.health, []);
  if (loading) return null;
  const [color, label] = error ? ["bg-red-500", "Server offline"] : data?.ai_configured ? ["bg-emerald-500", "AI ready"] : ["bg-amber-500", "AI key missing"];
  return (
    <Link href="/about#setup" className="hidden items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted sm:flex" title={data?.model ? `Model: ${data.model}` : undefined}>
      <span className={cn("size-2 rounded-full", color)} aria-hidden />
      {label}
    </Link>
  );
}
