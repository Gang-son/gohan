-- ============================================================================
-- THE MAGICAL BIRTHDAY JOURNEY — Persistent Cloud Storage & Database Schema
-- Compatible with Supabase Free Plan ($0/month):
--   • 1 GB persistent file storage (max 50 MB per single file upload)
--   • 500 MB PostgreSQL database
--   • 5 GB egress + 5 GB cached egress / month
--   • Note: Free projects pause after 7 days of inactivity (open once before Dec 7)
--
-- HOW TO RUN:
--   1. Create a free project at https://supabase.com
--   2. Go to SQL Editor → New Query → Paste this entire file → Run
--   3. Go to Authentication → Users → Add User (your email & password, check "Auto Confirm")
--   4. Go to Authentication → Sign In / Providers → turn OFF "Allow new users to sign up"
--      so ONLY your owner account can ever upload, replace, or delete media!
--   5. Paste your Project URL and Publishable/Anon Key into src/config/cloudConfig.ts
--      (or into Owner Dashboard → Cloud Sync)
-- ============================================================================

-- 1. Create persistent public-read storage bucket for original-quality media
insert into storage.buckets (id, name, public, file_size_limit)
values ('birthday-media', 'birthday-media', true, 52428800) -- 50 MB free-plan limit
on conflict (id) do update
set public = true,
    file_size_limit = 52428800;

-- 2. Persistent Photographs Table (unlimited rows, deduplicated via client_id)
create table if not exists public.mbj_photos (
  id uuid primary key default gen_random_uuid(),
  client_id text unique,
  name text not null,
  mime_type text not null default 'image/jpeg',
  size_bytes bigint not null default 0,
  storage_path text not null,
  public_url text not null,
  caption text not null default '',
  sort_order integer not null default 0,
  created_at_ms bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at timestamptz not null default now()
);

create index if not exists mbj_photos_sort_idx
  on public.mbj_photos (sort_order asc, created_at_ms asc);

-- 3. Persistent Media Slots Table ('voice', 'video', 'bgMusic')
create table if not exists public.mbj_media (
  slot_key text primary key check (slot_key in ('voice', 'video', 'bgMusic')),
  name text not null,
  mime_type text not null default '',
  size_bytes bigint not null default 0,
  storage_path text not null,
  public_url text not null,
  updated_at_ms bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at timestamptz not null default now()
);

-- 4. Persistent Exact Text Table (verbatim Birthday Letter & Secret Message)
create table if not exists public.mbj_text (
  id text primary key check (id = 'main'),
  letter text not null default '',
  secret_message text not null default '',
  updated_at_ms bigint not null default (extract(epoch from now()) * 1000)::bigint,
  updated_at timestamptz not null default now()
);

-- Ensure single main row exists without overwriting existing text
insert into public.mbj_text (id, letter, secret_message, updated_at_ms)
values ('main', '', '', 0)
on conflict (id) do nothing;

-- 5. Enable Row Level Security (RLS)
alter table public.mbj_photos enable row level security;
alter table public.mbj_media enable row level security;
alter table public.mbj_text enable row level security;

-- Drop existing policies safely so this script can be re-run without errors
drop policy if exists "mbj_photos_public_read" on public.mbj_photos;
drop policy if exists "mbj_photos_owner_write" on public.mbj_photos;
drop policy if exists "mbj_media_public_read" on public.mbj_media;
drop policy if exists "mbj_media_owner_write" on public.mbj_media;
drop policy if exists "mbj_text_public_read" on public.mbj_text;
drop policy if exists "mbj_text_owner_write" on public.mbj_text;

drop policy if exists "mbj_storage_public_read" on storage.objects;
drop policy if exists "mbj_storage_owner_insert" on storage.objects;
drop policy if exists "mbj_storage_owner_update" on storage.objects;
drop policy if exists "mbj_storage_owner_delete" on storage.objects;

-- 6. Public READ-ONLY policies (guests see all media automatically with zero login!)
create policy "mbj_photos_public_read"
  on public.mbj_photos for select
  to anon, authenticated
  using (true);

create policy "mbj_media_public_read"
  on public.mbj_media for select
  to anon, authenticated
  using (true);

create policy "mbj_text_public_read"
  on public.mbj_text for select
  to anon, authenticated
  using (true);

create policy "mbj_storage_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'birthday-media');

-- 7. Authenticated Owner WRITE policies (guests can NEVER modify or delete files!)
create policy "mbj_photos_owner_write"
  on public.mbj_photos for all
  to authenticated
  using (true)
  with check (true);

create policy "mbj_media_owner_write"
  on public.mbj_media for all
  to authenticated
  using (true)
  with check (true);

create policy "mbj_text_owner_write"
  on public.mbj_text for all
  to authenticated
  using (true)
  with check (true);

create policy "mbj_storage_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'birthday-media');

create policy "mbj_storage_owner_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'birthday-media')
  with check (bucket_id = 'birthday-media');

create policy "mbj_storage_owner_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'birthday-media');
