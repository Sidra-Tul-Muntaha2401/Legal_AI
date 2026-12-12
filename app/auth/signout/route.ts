import { NextResponse } from "next/server";

import { supabaseServer } from "@/lib/server/supabase";

export async function POST(req: Request) {
  const db = await supabaseServer();
  await db.auth.signOut();
  return NextResponse.redirect(new URL("/login", req.url), { status: 303 });
}
