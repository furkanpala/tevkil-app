-- =====================================================================
-- Avukat Tevkil — Phase 2: Users table, verification, RLS, storage
-- =====================================================================

-- ---------- Enums ----------------------------------------------------

create type public.user_role as enum ('avukat', 'stajyer');

create type public.verification_status as enum (
  'pending',
  'verified',
  'rejected'
);

-- ---------- Users table ----------------------------------------------

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,

  role             public.user_role not null,
  full_name        text not null,
  baro_city        text not null,
  sicil_no         text not null,
  phone            text not null,
  iban             text not null,

  -- Payment gateway (Phase 4) — sub-merchant on Iyzico/Stripe Connect.
  sub_merchant_key text,

  -- Verification (manually approved by admin in dashboard).
  verification_status            public.verification_status not null default 'pending',
  verification_document_url      text,
  verification_rejection_reason  text,
  verified_at                    timestamptz,

  -- Reputation — only mutated by triggers/server logic, never by user.
  rating          numeric(3, 2) not null default 0
                  check (rating >= 0 and rating <= 5),
  total_jobs_done integer not null default 0
                  check (total_jobs_done >= 0),

  -- "I'm at the courthouse" status (Phase 3 urgent-job feature).
  is_online_at_courthouse boolean not null default false,
  current_courthouse      text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.users is
  'Profile mirror of auth.users. Populated by on_auth_user_created trigger.';

-- ---------- Indexes --------------------------------------------------

-- Applicant ranking: highest-rated, most-experienced first.
create index users_ranking_idx
  on public.users (rating desc, total_jobs_done desc);

-- "Show urgent jobs to lawyers currently at this courthouse."
create index users_courthouse_idx
  on public.users (current_courthouse)
  where is_online_at_courthouse = true;

-- Admin verification queue.
create index users_verification_status_idx
  on public.users (verification_status, created_at)
  where verification_status = 'pending';

-- ---------- updated_at trigger ---------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger users_set_updated_at
  before update on public.users
  for each row
  execute function public.set_updated_at();

-- ---------- Mirror auth.users → public.users on signup --------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.users (
    id, role, full_name, baro_city, sicil_no, phone, iban
  )
  values (
    new.id,
    coalesce((meta->>'role')::public.user_role, 'avukat'),
    coalesce(meta->>'full_name', ''),
    coalesce(meta->>'baro_city', ''),
    coalesce(meta->>'sicil_no', ''),
    coalesce(meta->>'phone', ''),
    coalesce(meta->>'iban', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ---------- Backfill any users created before this migration --------

insert into public.users (id, role, full_name, baro_city, sicil_no, phone, iban)
select
  u.id,
  coalesce((u.raw_user_meta_data->>'role')::public.user_role, 'avukat'),
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.raw_user_meta_data->>'baro_city', ''),
  coalesce(u.raw_user_meta_data->>'sicil_no', ''),
  coalesce(u.raw_user_meta_data->>'phone', ''),
  coalesce(u.raw_user_meta_data->>'iban', '')
from auth.users u
where not exists (select 1 from public.users p where p.id = u.id);

-- ---------- Protect admin-only columns from end users ---------------
--
-- RLS lets us gate which ROWS a user can update, but not which COLUMNS.
-- This trigger reverts edits to admin-controlled columns when the
-- request comes from an end user (authenticated/anon JWT). Service-role
-- keys and direct DB connections bypass the check.

create or replace function public.users_protect_admin_columns()
returns trigger
language plpgsql
as $$
declare
  caller_role text := auth.role();
begin
  -- Direct DB / service_role / supabase_admin: no restrictions.
  if caller_role is null or caller_role not in ('authenticated', 'anon') then
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'id cannot be changed';
  end if;
  if new.role is distinct from old.role then
    raise exception 'role cannot be changed by user';
  end if;
  if new.verification_status is distinct from old.verification_status then
    raise exception 'verification_status is admin-only';
  end if;
  if new.verification_rejection_reason is distinct from old.verification_rejection_reason then
    raise exception 'verification_rejection_reason is admin-only';
  end if;
  if new.verified_at is distinct from old.verified_at then
    raise exception 'verified_at is admin-only';
  end if;
  if new.rating is distinct from old.rating then
    raise exception 'rating cannot be changed directly';
  end if;
  if new.total_jobs_done is distinct from old.total_jobs_done then
    raise exception 'total_jobs_done cannot be changed directly';
  end if;
  if new.sub_merchant_key is distinct from old.sub_merchant_key then
    raise exception 'sub_merchant_key is system-managed';
  end if;

  return new;
end;
$$;

create trigger users_protect_admin_columns
  before update on public.users
  for each row
  execute function public.users_protect_admin_columns();

-- ---------- Row-Level Security ---------------------------------------

alter table public.users enable row level security;

-- Anyone authenticated can read all profiles. Needed for:
--   * Ranking applicants by rating + jobs_done
--   * Showing reviewer/reviewee names on past reviews
-- IBAN / sub_merchant_key visibility is hidden in application code
-- (server actions / views) — never sent to other users' clients.
create policy "Profiles readable by authenticated users"
  on public.users
  for select
  to authenticated
  using (true);

-- Users can update their OWN row only. Column-protection trigger above
-- decides which fields they can actually change.
create policy "Users can update their own profile"
  on public.users
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- We deliberately do NOT add INSERT/DELETE policies:
--   * INSERTs come from the on_auth_user_created trigger only.
--   * DELETEs cascade from auth.users.

-- ---------- Storage: verification-documents bucket ------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'verification-documents',
  'verification-documents',
  false,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

-- Files must be stored under <user_uid>/<filename>. Each user can only
-- read/write inside their own folder.
create policy "Users can upload their own verification documents"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can view their own verification documents"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can update their own verification documents"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can delete their own verification documents"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
