import { NextResponse } from "next/server";

import { askLegal, legalHistory } from "@/lib/server/chat";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";

export const maxDuration = 120;

export const GET = handler(async () => {
  const { db } = await requireUser();
  return NextResponse.json(await legalHistory(db));
});

export const POST = handler(async (req: Request) => {
  const { db, user } = await requireUser();
  return NextResponse.json(await askLegal(db, user.id, await req.json().catch(() => ({}))));
});
