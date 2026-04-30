-- =====================================================================
-- Avukat Tevkil — Phase 3: Jobs + Applications
-- =====================================================================

-- ---------- Enums ----------------------------------------------------

create type public.job_type as enum (
  'durusma',  -- Duruşma
  'ifade',    -- İfade
  'kalem',    -- Kalem / Evrak (interns can apply to this)
  'diger'     -- Diğer
);

create type public.job_status as enum (
  'open',             -- Posted, accepting applications
  'pending_payment',  -- Applicant selected, employer must pay (Phase 4)
  'assigned',         -- Payment in escrow, work in progress
  'completed',        -- Funds released, both rated
  'cancelled'
);

create type public.application_status as enum (
  'pending',
  'accepted',
  'rejected',
  'withdrawn'
);

-- ---------- jobs -----------------------------------------------------

create table public.jobs (
  id          uuid primary key default gen_random_uuid(),
  employer_id uuid not null references public.users(id) on delete cascade,

  title       text not null check (length(title) between 3 and 120),
  description text not null check (length(description) between 10 and 4000),

  -- Normalized province-level courthouse name (matches users.current_courthouse).
  -- Constrained at app layer to BARO_CITIES; we don't FK an enum so the list
  -- can grow without migrations.
  courthouse  text not null,

  -- Freeform sub-location. e.g. "İstanbul Çağlayan Adliyesi 12. Asliye Hukuk".
  location    text not null check (length(location) between 3 and 200),

  job_type    public.job_type not null,
  scheduled_at timestamptz not null,
  is_urgent   boolean not null default false,

  agreed_price numeric(10, 2) not null check (agreed_price > 0),

  status                public.job_status not null default 'open',
  selected_applicant_id uuid references public.users(id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.jobs is
  'A delegation job posted by a lawyer (employer).';

create index jobs_open_feed_idx
  on public.jobs (is_urgent desc, scheduled_at asc)
  where status = 'open';

create index jobs_courthouse_open_idx
  on public.jobs (courthouse, is_urgent desc, scheduled_at asc)
  where status = 'open';

create index jobs_employer_idx on public.jobs (employer_id, created_at desc);
create index jobs_assigned_idx
  on public.jobs (selected_applicant_id, scheduled_at)
  where status in ('assigned', 'pending_payment');

create trigger jobs_set_updated_at
  before update on public.jobs
  for each row
  execute function public.set_updated_at();

-- ---------- applications --------------------------------------------

create table public.applications (
  id           uuid primary key default gen_random_uuid(),
  job_id       uuid not null references public.jobs(id) on delete cascade,
  applicant_id uuid not null references public.users(id) on delete cascade,
  status       public.application_status not null default 'pending',
  message      text check (length(message) <= 1000),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- One application per (job, applicant) pair.
  unique (job_id, applicant_id)
);

create index applications_job_idx on public.applications (job_id, status);
create index applications_applicant_idx
  on public.applications (applicant_id, created_at desc);

create trigger applications_set_updated_at
  before update on public.applications
  for each row
  execute function public.set_updated_at();

-- ---------- Constraint trigger: stajyer can only apply to 'kalem' --

create or replace function public.applications_check_role_eligibility()
returns trigger
language plpgsql
as $$
declare
  applicant_role public.user_role;
  applicant_status public.verification_status;
  target_job_type public.job_type;
  target_job_status public.job_status;
begin
  select role, verification_status
    into applicant_role, applicant_status
  from public.users where id = new.applicant_id;

  select job_type, status
    into target_job_type, target_job_status
  from public.jobs where id = new.job_id;

  if applicant_status is distinct from 'verified' then
    raise exception 'Başvuru için hesabınızın doğrulanmış olması gerekir.';
  end if;

  if applicant_role = 'stajyer' and target_job_type <> 'kalem' then
    raise exception 'Stajyer avukatlar yalnızca kalem/evrak işlerine başvurabilir.';
  end if;

  if target_job_status <> 'open' then
    raise exception 'Bu ilan başvurulara açık değil.';
  end if;

  -- Employer cannot apply to their own job.
  if exists (
    select 1 from public.jobs
    where id = new.job_id and employer_id = new.applicant_id
  ) then
    raise exception 'Kendi ilanınıza başvuramazsınız.';
  end if;

  return new;
end;
$$;

create trigger applications_check_role_eligibility
  before insert on public.applications
  for each row
  execute function public.applications_check_role_eligibility();

-- ---------- Constraint trigger: only verified avukats can post jobs

create or replace function public.jobs_check_employer_eligibility()
returns trigger
language plpgsql
as $$
declare
  employer_role public.user_role;
  employer_status public.verification_status;
begin
  select role, verification_status
    into employer_role, employer_status
  from public.users where id = new.employer_id;

  if employer_status is distinct from 'verified' then
    raise exception 'İlan oluşturmak için hesabınızın doğrulanmış olması gerekir.';
  end if;

  if employer_role <> 'avukat' then
    raise exception 'Yalnızca avukatlar ilan oluşturabilir.';
  end if;

  return new;
end;
$$;

create trigger jobs_check_employer_eligibility
  before insert on public.jobs
  for each row
  execute function public.jobs_check_employer_eligibility();

-- ---------- RLS: jobs ----------------------------------------------

alter table public.jobs enable row level security;

-- Read: anyone authenticated sees open jobs and any job they're a party to.
create policy "Jobs visibility"
  on public.jobs
  for select
  to authenticated
  using (
    status = 'open'
    or employer_id = auth.uid()
    or selected_applicant_id = auth.uid()
    or exists (
      select 1 from public.applications a
      where a.job_id = jobs.id and a.applicant_id = auth.uid()
    )
  );

create policy "Verified avukats can create jobs"
  on public.jobs
  for insert
  to authenticated
  with check (employer_id = auth.uid());

create policy "Employer can update their own job"
  on public.jobs
  for update
  to authenticated
  using (employer_id = auth.uid())
  with check (employer_id = auth.uid());

create policy "Employer can delete their open job"
  on public.jobs
  for delete
  to authenticated
  using (employer_id = auth.uid() and status = 'open');

-- ---------- RLS: applications -------------------------------------

alter table public.applications enable row level security;

create policy "Application visibility"
  on public.applications
  for select
  to authenticated
  using (
    applicant_id = auth.uid()
    or exists (
      select 1 from public.jobs j
      where j.id = applications.job_id and j.employer_id = auth.uid()
    )
  );

create policy "Authenticated can apply"
  on public.applications
  for insert
  to authenticated
  with check (applicant_id = auth.uid());

create policy "Applicant can update their own application"
  on public.applications
  for update
  to authenticated
  using (applicant_id = auth.uid())
  with check (applicant_id = auth.uid());

create policy "Employer can update applications on their job"
  on public.applications
  for update
  to authenticated
  using (
    exists (
      select 1 from public.jobs j
      where j.id = applications.job_id and j.employer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.jobs j
      where j.id = applications.job_id and j.employer_id = auth.uid()
    )
  );

-- ---------- Atomic accept: select one, reject others, lock job ----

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
begin
  select a.job_id, a.applicant_id, j.employer_id, j.status
    into v_job_id, v_applicant, v_employer, v_status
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

  -- Move job to pending_payment (Phase 4 will release once paid).
  update public.jobs
     set status = 'pending_payment',
         selected_applicant_id = v_applicant
   where id = v_job_id;
end;
$$;

grant execute on function public.accept_application(uuid) to authenticated;
