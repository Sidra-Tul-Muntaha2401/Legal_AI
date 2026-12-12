-- LegalSaathi AI database. Run once in Supabase: Dashboard -> SQL Editor -> New query -> paste this file -> Run.
-- Every table has Row Level Security: a signed-in user can only see and change their own rows.

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  filename text not null,
  file_type text not null check (file_type in ('pdf', 'docx', 'image')),
  file_size integer not null,
  storage_path text not null,
  page_count integer not null default 0,
  pages jsonb not null default '[]'::jsonb,           -- extracted text, one string per page
  text_chars integer not null default 0,
  processing_status text not null check (processing_status in ('extracted', 'no_text', 'analyzed')),
  warning text,
  created_at timestamptz not null default now()
);

create table if not exists public.analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document_id uuid not null references public.documents (id) on delete cascade,
  document_type text not null default '',
  summary text not null default '',
  result jsonb not null,
  model text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  document_id uuid not null references public.documents (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  message text not null,
  response_language text not null default 'en',
  details jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.legal_queries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  question text not null,
  result jsonb not null,
  jurisdiction text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  count integer not null default 0,
  primary key (user_id, day)
);

create index if not exists documents_user_created on public.documents (user_id, created_at desc);
create index if not exists analyses_document on public.analyses (document_id, created_at desc);
create index if not exists analyses_user_created on public.analyses (user_id, created_at desc);
create index if not exists chat_document on public.chat_messages (document_id, created_at);
create index if not exists legal_user_created on public.legal_queries (user_id, created_at desc);

alter table public.documents enable row level security;
alter table public.analyses enable row level security;
alter table public.chat_messages enable row level security;
alter table public.legal_queries enable row level security;
alter table public.ai_usage enable row level security;

-- Newer Supabase projects no longer give the API roles table access by default; RLS below still limits rows.
grant select, insert, update, delete on public.documents, public.analyses, public.chat_messages, public.legal_queries to authenticated;
grant select on public.ai_usage to authenticated;

drop policy if exists "own documents" on public.documents;
create policy "own documents" on public.documents for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Analyses and chat messages must also point at one of the user's own documents.
drop policy if exists "own analyses" on public.analyses;
create policy "own analyses" on public.analyses for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (select 1 from public.documents d where d.id = document_id and d.user_id = (select auth.uid())));

drop policy if exists "own chat" on public.chat_messages;
create policy "own chat" on public.chat_messages for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and exists (select 1 from public.documents d where d.id = document_id and d.user_id = (select auth.uid())));

drop policy if exists "own legal queries" on public.legal_queries;
create policy "own legal queries" on public.legal_queries for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Users may read their usage but only change it through use_ai_quota().
drop policy if exists "read own usage" on public.ai_usage;
create policy "read own usage" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);

-- Count one AI action for the current user today (UTC). Returns false when the daily limit is used up.
create or replace function public.use_ai_quota(daily_limit integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used integer;
begin
  if uid is null then
    return false;
  end if;
  insert into public.ai_usage (user_id, day, count)
  values (uid, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, day) do update set count = public.ai_usage.count + 1
  returning count into used;
  return used <= daily_limit;
end;
$$;

revoke all on function public.use_ai_quota(integer) from public, anon;
grant execute on function public.use_ai_quota(integer) to authenticated;

-- Private storage bucket for uploaded files (10 MB limit). Files live under "<user id>/...".
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', false, 10485760,
        array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload own files" on storage.objects;
create policy "upload own files" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "read own files" on storage.objects;
create policy "read own files" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "delete own files" on storage.objects;
create policy "delete own files" on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = (select auth.uid())::text);
