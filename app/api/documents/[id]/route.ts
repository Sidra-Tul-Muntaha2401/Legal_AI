import { NextResponse } from "next/server";

import { deleteDocument, detailOut, getDocument } from "@/lib/server/documents";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

export const GET = handler(async (_req: Request, ctx: RouteContext<"/api/documents/[id]">) => {
  const { db } = await requireUser();
  return NextResponse.json(detailOut(await getDocument(db, (await ctx.params).id)));
});

export const DELETE = handler(async (_req: Request, ctx: RouteContext<"/api/documents/[id]">) => {
  const { db } = await requireUser();
  await deleteDocument(db, (await ctx.params).id);
  return new Response(null, { status: 204 });
});
