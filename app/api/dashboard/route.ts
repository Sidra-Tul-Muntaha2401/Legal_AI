import { NextResponse } from "next/server";

import { listAnalyses } from "@/lib/server/analysis";
import { settings } from "@/lib/server/config";
import { listDocuments } from "@/lib/server/documents";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

export const GET = handler(async () => {
  const { db } = await requireUser();
  const count = async (table: string) => (await db.from(table).select("id", { count: "exact", head: true })).count ?? 0;
  const [documents, analyses, total_chat_messages, used] = await Promise.all([
    listDocuments(db),
    listAnalyses(db, null, 5),
    count("chat_messages"),
    db.from("ai_usage").select("count").eq("day", new Date().toISOString().slice(0, 10)).maybeSingle(),
  ]);
  const s = settings();
  return NextResponse.json({
    total_documents: documents.length,
    analyzed_documents: documents.filter((d) => d.analysis_count > 0).length,
    total_analyses: documents.reduce((n, d) => n + d.analysis_count, 0),
    total_chat_messages,
    recent_documents: documents.slice(0, 5),
    recent_analyses: analyses,
    supported_formats: ["PDF", "DOCX", "JPG", "PNG"],
    max_upload_size_mb: s.maxUploadMb,
    ai_used_today: used.data?.count ?? 0,
    daily_ai_limit: s.dailyAiLimit,
  });
});
