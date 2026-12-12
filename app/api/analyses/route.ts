import { NextResponse } from "next/server";

import { listAnalyses } from "@/lib/server/analysis";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

export const GET = handler(async (req: Request) => {
  const { db } = await requireUser();
  return NextResponse.json(await listAnalyses(db, new URL(req.url).searchParams.get("document_id")));
});
