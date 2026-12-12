import { NextResponse } from "next/server";

import { askDocument, history } from "@/lib/server/chat";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

export const maxDuration = 120;

export const GET = handler(async (_req: Request, ctx: RouteContext<"/api/chat/document/[id]">) => {
  const { db } = await requireUser();
  return NextResponse.json(await history(db, (await ctx.params).id));
});

export const POST = handler(async (req: Request, ctx: RouteContext<"/api/chat/document/[id]">) => {
  const { db, user } = await requireUser();
  return NextResponse.json(await askDocument(db, user.id, (await ctx.params).id, await req.json().catch(() => ({}))));
});
