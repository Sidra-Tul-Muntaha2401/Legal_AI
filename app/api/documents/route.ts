import { NextResponse } from "next/server";

import { listDocuments, registerUpload } from "@/lib/server/documents";
import { handler } from "@/lib/server/errors";
import { requireUser } from "@/lib/server/supabase";
import { RegisterUploadRequest } from "@/lib/schemas";

export const maxDuration = 120; // photo OCR can take a while

export const GET = handler(async () => {
  const { db } = await requireUser();
  return NextResponse.json(await listDocuments(db));
});

export const POST = handler(async (req: Request) => {
  const { db, user } = await requireUser();
  const body = RegisterUploadRequest.parse(await req.json().catch(() => ({})));
  return NextResponse.json(await registerUpload(db, user.id, body.storage_path, body.filename), { status: 201 });
});
