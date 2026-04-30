-- =====================================================================
-- Widen job-documents bucket write access to both parties (employer
-- AND assigned applicant). Originally restricted to employer-only for
-- the PoA upload flow, but messaging needs both parties able to send
-- file attachments. The PoA reference itself remains employer-only at
-- the application layer (jobs.power_of_attorney_url update).
-- =====================================================================

drop policy if exists "Job docs: employer can upload" on storage.objects;
drop policy if exists "Job docs: employer can update" on storage.objects;
drop policy if exists "Job docs: employer can delete" on storage.objects;

create policy "Job docs: parties can upload"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'job-documents'
    and public.user_can_access_job_documents(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

create policy "Job docs: parties can update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'job-documents'
    and public.user_can_access_job_documents(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

create policy "Job docs: parties can delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'job-documents'
    and public.user_can_access_job_documents(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );
