-- =====================================================================
-- Fix: infinite recursion between jobs ↔ applications RLS policies.
--
-- The previous policies cross-referenced each other:
--   * jobs SELECT EXISTS(applications WHERE ...)   ← evaluates RLS on applications
--   * applications SELECT EXISTS(jobs WHERE ...)   ← evaluates RLS on jobs
-- Postgres detects this as a cycle and aborts with code 42P17.
--
-- Fix: replace the cross-table EXISTS checks with SECURITY DEFINER helper
-- functions that bypass RLS internally.
-- =====================================================================

create or replace function public.user_has_application_on_job(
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
    select 1
    from public.applications
    where job_id = p_job_id
      and applicant_id = p_user_id
  );
$$;

create or replace function public.user_is_job_employer(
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
    select 1
    from public.jobs
    where id = p_job_id
      and employer_id = p_user_id
  );
$$;

grant execute on function public.user_has_application_on_job(uuid, uuid) to authenticated;
grant execute on function public.user_is_job_employer(uuid, uuid) to authenticated;

-- ---------- Recreate jobs SELECT policy ----------------------------

drop policy if exists "Jobs visibility" on public.jobs;

create policy "Jobs visibility"
  on public.jobs
  for select
  to authenticated
  using (
    status = 'open'
    or employer_id = auth.uid()
    or selected_applicant_id = auth.uid()
    or public.user_has_application_on_job(id, auth.uid())
  );

-- ---------- Recreate applications policies ------------------------

drop policy if exists "Application visibility" on public.applications;

create policy "Application visibility"
  on public.applications
  for select
  to authenticated
  using (
    applicant_id = auth.uid()
    or public.user_is_job_employer(job_id, auth.uid())
  );

drop policy if exists "Employer can update applications on their job"
  on public.applications;

create policy "Employer can update applications on their job"
  on public.applications
  for update
  to authenticated
  using (public.user_is_job_employer(job_id, auth.uid()))
  with check (public.user_is_job_employer(job_id, auth.uid()));
