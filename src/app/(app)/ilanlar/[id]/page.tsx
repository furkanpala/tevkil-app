import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Banknote,
  Flame,
  Building2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  JOB_STATUS_LABELS,
  JOB_TYPE_LABELS,
  STAJYER_ELIGIBLE_TYPES,
  type JobType,
} from "@/lib/data/job-types";
import { Avatar } from "@/components/ui/avatar";
import { ApplicantsList } from "./applicants-list";
import { ApplyForm } from "./apply-form";
import { ApplicationStatusCard } from "./application-status";
import { PoASection } from "./poa-section";

export const metadata = { title: "İlan Detayı | Avukat Tevkil" };

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data: job } = await supabase
    .from("jobs")
    .select(
      `id, title, description, courthouse, location, job_type, scheduled_at,
       is_urgent, agreed_price, status, employer_id, selected_applicant_id,
       power_of_attorney_url, created_at,
       employer:users!jobs_employer_id_fkey (id, full_name, avatar_url, baro_city, rating, total_jobs_done)`,
    )
    .eq("id", id)
    .maybeSingle();

  if (!job) notFound();

  const { data: viewer } = await supabase
    .from("users")
    .select("role, verification_status")
    .eq("id", user.id)
    .single();

  const isEmployer = job.employer_id === user.id;
  const dt = new Date(job.scheduled_at);

  // The viewer's own application on this job (if any).
  const { data: ownApplication } = await supabase
    .from("applications")
    .select("id, status, message, proposed_price, created_at")
    .eq("job_id", id)
    .eq("applicant_id", user.id)
    .maybeSingle();

  // For employer view: list of applications with applicant profile.
  const applications = isEmployer
    ? (
        await supabase
          .from("applications")
          .select(
            `id, status, message, proposed_price, created_at,
             applicant:users!applications_applicant_id_fkey (
               id, full_name, avatar_url, role, baro_city, rating, total_jobs_done
             )`,
          )
          .eq("job_id", id)
          .order("created_at", { ascending: false })
      ).data
    : null;

  const isAssignedApplicant = job.selected_applicant_id === user.id;
  const showPoA =
    (isEmployer || isAssignedApplicant) &&
    job.selected_applicant_id !== null &&
    job.status !== "cancelled";

  return (
    <main className="mx-auto max-w-4xl w-full px-4 py-10 space-y-6">
      <div>
        <Link
          href="/ilanlar"
          className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-4 w-4" /> İlanlara dön
        </Link>
      </div>

      <Card
        className={
          job.is_urgent ? "border-destructive/50 bg-destructive/5" : undefined
        }
      >
        <CardHeader>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2 items-center">
                {job.is_urgent ? (
                  <Badge variant="destructive" className="gap-1">
                    <Flame className="h-3 w-3" /> Acil
                  </Badge>
                ) : null}
                <Badge variant="secondary">
                  {JOB_TYPE_LABELS[job.job_type as JobType]}
                </Badge>
                <Badge variant="outline">
                  {JOB_STATUS_LABELS[job.status] ?? job.status}
                </Badge>
              </div>
              <CardTitle className="text-2xl">{job.title}</CardTitle>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold flex items-center gap-1">
                <Banknote className="h-6 w-6" />
                {Number(job.agreed_price).toLocaleString("tr-TR")} ₺
              </div>
              <p className="text-xs text-muted-foreground">Anlaşılan Tutar</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <Info icon={<Building2 className="h-4 w-4" />} label="Şehir">
              {job.courthouse}
            </Info>
            <Info icon={<MapPin className="h-4 w-4" />} label="Konum">
              {job.location}
            </Info>
            <Info icon={<Calendar className="h-4 w-4" />} label="Tarih">
              {dt.toLocaleString("tr-TR", {
                dateStyle: "full",
                timeStyle: "short",
              })}
            </Info>
            <Info icon={<></>} label="İlanı Veren">
              {job.employer ? (
                <Link
                  href={`/profil/${job.employer.id}`}
                  className="inline-flex items-center gap-2 hover:underline"
                >
                  <Avatar
                    src={job.employer.avatar_url}
                    name={job.employer.full_name}
                    size="sm"
                  />
                  <span>
                    {job.employer.full_name}
                    <span className="text-muted-foreground">
                      {" "}
                      · {job.employer.baro_city}
                    </span>
                    {Number(job.employer.rating ?? 0) > 0 ? (
                      <span className="text-muted-foreground">
                        {" "}
                        · ★{Number(job.employer.rating).toFixed(2)} ·{" "}
                        {job.employer.total_jobs_done ?? 0} iş
                      </span>
                    ) : null}
                  </span>
                </Link>
              ) : (
                "—"
              )}
            </Info>
          </div>

          <div>
            <h3 className="text-sm font-semibold mb-1">Açıklama</h3>
            <p className="text-sm whitespace-pre-wrap">{job.description}</p>
          </div>
        </CardContent>
      </Card>

      {showPoA ? (
        <PoASection
          jobId={job.id}
          isEmployer={isEmployer}
          hasDocument={!!job.power_of_attorney_url}
        />
      ) : null}

      {isEmployer ? (
        <ApplicantsList
          applications={applications ?? []}
          jobStatus={job.status}
          listedPrice={Number(job.agreed_price)}
        />
      ) : ownApplication ? (
        <ApplicationStatusCard application={ownApplication} />
      ) : (
        <ApplyGate
          jobId={job.id}
          jobType={job.job_type as JobType}
          jobStatus={job.status}
          listedPrice={Number(job.agreed_price)}
          viewerRole={viewer?.role ?? "avukat"}
          viewerVerified={viewer?.verification_status === "verified"}
        />
      )}
    </main>
  );
}

function Info({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5 text-muted-foreground">{icon}</div>
      <div className="min-w-0">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">
          {label}
        </div>
        <div className="font-medium break-words">{children}</div>
      </div>
    </div>
  );
}

function ApplyGate({
  jobId,
  jobType,
  jobStatus,
  listedPrice,
  viewerRole,
  viewerVerified,
}: {
  jobId: string;
  jobType: JobType;
  jobStatus: string;
  listedPrice: number;
  viewerRole: "avukat" | "stajyer";
  viewerVerified: boolean;
}) {
  if (jobStatus !== "open") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Başvuru kapalı</CardTitle>
          <CardDescription>
            Bu ilan artık başvurulara açık değil.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!viewerVerified) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Başvuru için doğrulama gerekli</CardTitle>
          <CardDescription>
            Bu ilana başvurmak için hesabınızın doğrulanmış olması gerekir.{" "}
            <Link href="/panel" className="underline">
              Panelden belgenizi yükleyin
            </Link>
            .
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (
    viewerRole === "stajyer" &&
    !STAJYER_ELIGIBLE_TYPES.includes(jobType)
  ) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bu ilana başvuramazsınız</CardTitle>
          <CardDescription>
            Stajyer avukatlar yalnızca <strong>Kalem / Evrak</strong> türündeki
            ilanlara başvurabilir.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return <ApplyForm jobId={jobId} listedPrice={listedPrice} />;
}
