-- =====================================================================
-- Per-job messaging between employer and selected applicant.
--
-- Both text and file messages live in the same table. File payloads
-- are stored in the existing job-documents bucket under
-- <job_id>/messages/<filename>; the messages row only carries the path.
-- =====================================================================

create table public.messages (
  id         uuid primary key default gen_random_uuid(),
  job_id     uuid not null references public.jobs(id) on delete cascade,
  sender_id  uuid not null references public.users(id) on delete cascade,

  body       text check (body is null or length(body) <= 4000),

  -- Optional file attachment in job-documents bucket.
  file_path  text,
  file_name  text,
  file_mime  text,

  created_at timestamptz not null default now(),

  -- A message must carry text, a file, or both — not be empty.
  check (body is not null or file_path is not null)
);

create index messages_job_idx on public.messages (job_id, created_at);

-- Realtime: enable change-data feed for this table.
alter publication supabase_realtime add table public.messages;

-- ---------- RLS -----------------------------------------------------

alter table public.messages enable row level security;

-- Only the employer or the assigned applicant of the job can read/write
-- messages. user_can_access_job_documents already encodes that rule.
create policy "Messages: parties can read"
  on public.messages
  for select
  to authenticated
  using (public.user_can_access_job_documents(job_id, auth.uid()));

create policy "Messages: parties can send"
  on public.messages
  for insert
  to authenticated
  with check (
    sender_id = auth.uid()
    and public.user_can_access_job_documents(job_id, auth.uid())
  );

-- No UPDATE/DELETE policies: messages are immutable once sent.
