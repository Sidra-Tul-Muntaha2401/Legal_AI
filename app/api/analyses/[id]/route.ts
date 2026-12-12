import { NextResponse } from "next/server";

import { getAnalysis } from "@/lib/server/analysis";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

export const GET = handler(async (_req: Request, ctx: RouteContext<"/api/analyses/[id]">) => {
  const { db } = await requireUser();
  return NextResponse.json(await getAnalysis(db, (await ctx.params).id));
});
