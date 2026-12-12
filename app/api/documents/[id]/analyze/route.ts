import { NextResponse } from "next/server";

import { analyzeDocument } from "@/lib/server/analysis";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

// Long documents are sent in parts and may wait for the free per-minute limit. 300 s is the Vercel Hobby maximum.
export const maxDuration = 300;

export const POST = handler(async (_req: Request, ctx: RouteContext<"/api/documents/[id]/analyze">) => {
  const { db, user } = await requireUser();
  return NextResponse.json(await analyzeDocument(db, user.id, (await ctx.params).id), { status: 201 });
});
