-- =====================================================================
-- Phase 3.5: Public profiles, avatar, bio, price negotiation, PoA upload
-- =====================================================================

-- ---------- New columns on users ------------------------------------

alter table public.users
  add column bio text check (bio is null or length(bio) <= 1000),
  add column avatar_url text;

-- ---------- New column on applications: counter-offer --------------

alter table public.applications
  add column proposed_price numeric(10, 2)
    check (proposed_price is null or proposed_price > 0);

-- ---------- New column on jobs: power-of-attorney path ------------

alter table public.jobs
  add column power_of_attorney_url text;

-- ---------- Storage: avatars (public) -----------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152, -- 2 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Avatars: public read"
  on storage.objects
  for select
  to public
  using (bucket_id = 'avatars');

create policy "Avatars: users upload to own folder"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Avatars: users update own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Avatars: users delete own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------- Storage: job-documents (private, employer ↔ applicant) -

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'job-documents',
  'job-documents',
  false,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

-- Helper: can this user access this job's documents?
-- Employer always; assigned applicant only after acceptance.
create or replace function public.user_can_access_job_documents(
  p_job_id uuid,
  p_user_id uuid
)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.jobs
    where id = p_job_id
      and (employer_id = p_user_id or selected_applicant_id = p_user_id)
  );
$$;

grant execute on function public.user_can_access_job_documents(uuid, uuid)
  to authenticated;

create policy "Job docs: employer or assigned applicant can read"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'job-documents'
    and public.user_can_access_job_documents(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

-- Only the employer can upload documents for their job.
create policy "Job docs: employer can upload"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'job-documents'
    and public.user_is_job_employer(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

create policy "Job docs: employer can update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'job-documents'
    and public.user_is_job_employer(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

create policy "Job docs: employer can delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'job-documents'
    and public.user_is_job_employer(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

-- ---------- Update accept_application: honor proposed_price -------

create or replace function public.accept_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_job_id uuid;
  v_applicant uuid;
  v_employer uuid;
  v_status public.job_status;
  v_proposed numeric(10, 2);
begin
  select a.job_id, a.applicant_id, a.proposed_price, j.employer_id, j.status
    into v_job_id, v_applicant, v_proposed, v_employer, v_status
  from public.applications a
  join public.jobs j on j.id = a.job_id
  where a.id = p_application_id;

  if v_job_id is null then
    raise exception 'Başvuru bulunamadı.';
  end if;

  if v_employer <> auth.uid() then
    raise exception 'Bu başvuruyu kabul etme yetkiniz yok.';
  end if;

  if v_status <> 'open' then
    raise exception 'İlan açık değil.';
  end if;

  update public.applications
     set status = 'accepted'
   where id = p_application_id;

  update public.applications
     set status = 'rejected'
   where job_id = v_job_id and id <> p_application_id and status = 'pending';

  -- If applicant proposed a counter-price, honor it now.
  update public.jobs
     set status = 'pending_payment',
         selected_applicant_id = v_applicant,
         agreed_price = coalesce(v_proposed, agreed_price)
   where id = v_job_id;
end;
$$;

-- ---------- Column protection: bio and avatar are user-editable ---
-- The existing users_protect_admin_columns trigger doesn't list bio
-- or avatar_url, so they're already user-writable. Nothing to change.

-- ---------- Protect agreed_price from end-user updates ------------
-- The job's agreed_price can change via the accept_application RPC
-- (security definer, bypasses this check). For direct updates by an
-- employer through the UPDATE policy, agreed_price should be locked
-- once the job leaves 'open' status.

create or replace function public.jobs_protect_locked_columns()
returns trigger
language plpgsql
as $$
begin
  if auth.role() not in ('authenticated', 'anon') then
    return new;
  end if;

  -- Once a job leaves 'open', employer cannot change price/details.
  if old.status <> 'open' then
    if new.agreed_price is distinct from old.agreed_price
       or new.title is distinct from old.title
       or new.description is distinct from old.description
       or new.scheduled_at is distinct from old.scheduled_at
       or new.courthouse is distinct from old.courthouse
       or new.location is distinct from old.location
       or new.job_type is distinct from old.job_type then
      raise exception 'İlan kabul edildikten sonra detaylar değiştirilemez.';
    end if;
  end if;

  return new;
end;
$$;

create trigger jobs_protect_locked_columns
  before update on public.jobs
  for each row
  execute function public.jobs_protect_locked_columns();
