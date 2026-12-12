import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { SUPABASE_KEY, SUPABASE_URL, supabaseConfigured } from "../supabase-config";
import { settings } from "./config";
import { AppError } from "./errors";

/** Supabase client acting as the signed-in user (their cookie session), so Row Level Security applies to every query. */
export async function supabaseServer() {
  if (!supabaseConfigured()) {
    throw new AppError(503, "db_not_configured", "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (see README).");
  }
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // called from a place that cannot set cookies; proxy.ts refreshes the session instead
        }
      },
    },
  });
}

export type Db = Awaited<ReturnType<typeof supabaseServer>>;

export async function requireUser(): Promise<{ db: Db; user: User }> {
  const db = await supabaseServer();
  const { data } = await db.auth.getUser();
  if (!data.user) throw new AppError(401, "unauthorized", "Your session has ended. Please sign in again.");
  return { db, user: data.user };
}

/** Throw a friendly error when a database call fails. */
export function check<T>(res: { data: T; error: { message: string } | null }, what = "The database request"): T {
  if (res.error) {
    console.error(`${what} failed: ${res.error.message}`);
    throw new AppError(500, "db_error", `${what} failed. If you just set up Supabase, make sure you ran supabase/migrations/0001_init.sql.`);
  }
  return res.data;
}

/** Per-user daily limit on AI actions, so one person cannot use up the shared free Groq quota. */
export async function consumeAiQuota(db: Db): Promise<void> {
  const limit = settings().dailyAiLimit;
  const ok = check(await db.rpc("use_ai_quota", { daily_limit: limit }), "Checking your daily limit");
  if (!ok) throw new AppError(429, "daily_limit", `You have used today's ${limit} free AI actions. Please come back tomorrow.`);
}
