import { NextResponse } from "next/server";

import { explainClause } from "@/lib/server/chat";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

export const maxDuration = 60;

export const POST = handler(async (req: Request) => {
  const { db } = await requireUser();
  return NextResponse.json(await explainClause(db, await req.json().catch(() => ({}))));
});
