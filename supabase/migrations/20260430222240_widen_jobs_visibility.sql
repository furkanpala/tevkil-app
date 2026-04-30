-- =====================================================================
-- Widen jobs SELECT visibility so public profiles can list job history.
--
-- Before: only `status = 'open'` was publicly visible. Profiles couldn't
-- show "Yaptığım İşler" / "İlanlarım" sections for users other than
-- the viewer themselves.
--
-- After: any non-cancelled job is publicly visible to authenticated
-- users. Cancelled jobs remain visible only to the parties involved
-- (employer, selected applicant, applicants who applied).
-- =====================================================================

drop policy if exists "Jobs visibility" on public.jobs;

create policy "Jobs visibility"
  on public.jobs
  for select
  to authenticated
  using (
    status <> 'cancelled'
    or employer_id = auth.uid()
    or selected_applicant_id = auth.uid()
    or public.user_has_application_on_job(id, auth.uid())
  );
