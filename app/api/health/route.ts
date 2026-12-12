import { NextResponse } from "next/server";

import { aiConfigured, settings } from "@/lib/server/config";
import { supabaseConfigured } from "@/lib/supabase-config";

export function GET() {
  const s = settings();
  return NextResponse.json({ status: "ok", ai_configured: aiConfigured(), db_configured: supabaseConfigured(), model: s.textModel, vision_model: s.visionModel, max_upload_size_mb: s.maxUploadMb, daily_ai_limit: s.dailyAiLimit });
}
