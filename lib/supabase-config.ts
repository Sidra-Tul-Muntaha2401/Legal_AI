// NEXT_PUBLIC_ values are safe in the browser: Row Level Security in the database decides what each user can see.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
export const supabaseConfigured = () => Boolean(SUPABASE_URL && SUPABASE_KEY);
export const BUCKET = "documents";
