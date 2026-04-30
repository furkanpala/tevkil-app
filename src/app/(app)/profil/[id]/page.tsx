import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  Award,
  Banknote,
  Calendar,
  MapPin,
  Flame,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "@/components/ui/avatar";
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
  type JobType,
} from "@/lib/data/job-types";
import { cn } from "@/lib/utils";

export const metadata = { title: "Profil | Avukat Tevkil" };

export default async function PublicProfilePage({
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

  const { data: profile } = await supabase
    .from("users")
    .select(
      "id, full_name, role, baro_city, sicil_no, rating, total_jobs_done, bio, avatar_url, verification_status, created_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (!profile) notFound();

  const roleLabel = profile.role === "stajyer" ? "Stajyer Avukat" : "Avukat";
  const isReliable =
    Number(profile.rating) > 4.5 && profile.total_jobs_done > 10;
  const isOwnProfile = profile.id === user.id;

  // İlanlarım: jobs this user posted (visible to anyone except cancelled).
  // Only avukats can post, so for stajyers this will be empty.
  const { data: postedJobs } =
    profile.role === "avukat"
      ? await supabase
          .from("jobs")
          .select(
            "id, title, courthouse, location, job_type, status, scheduled_at, agreed_price, is_urgent",
          )
          .eq("employer_id", profile.id)
          .neq("status", "cancelled")
          .order("created_at", { ascending: false })
          .limit(20)
      : { data: null };

  // Yaptığım İşler: jobs where this user was the selected applicant.
  const { data: workedJobs } = await supabase
    .from("jobs")
    .select(
      "id, title, courthouse, location, job_type, status, scheduled_at, agreed_price, is_urgent",
    )
    .eq("selected_applicant_id", profile.id)
    .in("status", ["pending_payment", "assigned", "completed"])
    .order("scheduled_at", { ascending: false })
    .limit(20);

  return (
    <main className="mx-auto max-w-3xl w-full px-4 py-10 space-y-6">
      <Link
        href="/ilanlar"
        className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
      >
        <ArrowLeft className="h-4 w-4" /> Geri
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start gap-4">
            <Avatar
              src={profile.avatar_url}
              name={profile.full_name}
              size="xl"
            />
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-2xl">
                  {profile.full_name || "İsimsiz Kullanıcı"}
                </CardTitle>
                {profile.verification_status === "verified" ? (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Doğrulanmış
                  </Badge>
                ) : null}
                {isReliable ? (
                  <Badge variant="success" className="gap-1">
                    <Award className="h-3.5 w-3.5" /> Güvenilir Tevkil
                  </Badge>
                ) : null}
              </div>
              <CardDescription className="space-x-2">
                <span>{roleLabel}</span>
                <span>·</span>
                <span>{profile.baro_city}</span>
                <span>·</span>
                <span>Sicil: {profile.sicil_no}</span>
              </CardDescription>

              <div className="flex items-center gap-4 text-sm pt-1">
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-semibold">
                    {Number(profile.rating).toFixed(2)}
                  </span>
                  <span className="text-muted-foreground">/ 5</span>
                </span>
                <span className="text-muted-foreground">·</span>
                <span>
                  <span className="font-semibold">
                    {profile.total_jobs_done}
                  </span>{" "}
                  <span className="text-muted-foreground">tamamlanan iş</span>
                </span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold mb-1">Hakkında</h3>
            {profile.bio ? (
              <p className="text-sm whitespace-pre-wrap">{profile.bio}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                {isOwnProfile
                  ? "Henüz bir tanıtım yazısı eklemediniz. Panelden ekleyebilirsiniz."
                  : "Henüz bir tanıtım yazısı yok."}
              </p>
            )}
          </div>

          {isOwnProfile ? (
            <div className="text-sm">
              <Link href="/panel" className="underline hover:no-underline">
                Profilinizi düzenleyin →
              </Link>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {profile.role === "avukat" ? (
        <JobsSection
          title="İlanlarım"
          description={
            isOwnProfile
              ? "Açtığınız tevkil ilanları."
              : `${profile.full_name} tarafından açılan ilanlar.`
          }
          jobs={postedJobs ?? []}
          emptyText={
            isOwnProfile
              ? "Henüz ilan oluşturmadınız."
              : "Bu kullanıcının açık veya tamamlanmış ilanı yok."
          }
        />
      ) : null}

      <JobsSection
        title="Yaptığım İşler"
        description={
          isOwnProfile
            ? "Tevkil olarak seçildiğiniz işler."
            : `${profile.full_name} tarafından üstlenilen işler.`
        }
        jobs={workedJobs ?? []}
        emptyText={
          isOwnProfile
            ? "Henüz bir tevkil işi üstlenmediniz."
            : "Bu kullanıcı henüz bir tevkil işi üstlenmedi."
        }
      />
    </main>
  );
}

type JobSummary = {
  id: string;
  title: string;
  courthouse: string;
  location: string;
  job_type: JobType;
  status: string;
  scheduled_at: string;
  agreed_price: number;
  is_urgent: boolean;
};

function JobsSection({
  title,
  description,
  jobs,
  emptyText,
}: {
  title: string;
  description: string;
  jobs: JobSummary[];
  emptyText: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          {title}
          <span className="text-muted-foreground font-normal text-sm">
            ({jobs.length})
          </span>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {jobs.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          jobs.map((j) => <JobSummaryRow key={j.id} job={j} />)
        )}
      </CardContent>
    </Card>
  );
}

function JobSummaryRow({ job }: { job: JobSummary }) {
  const dt = new Date(job.scheduled_at);
  const statusVariant =
    job.status === "completed"
      ? "success"
      : job.status === "open"
        ? "default"
        : job.status === "assigned" || job.status === "pending_payment"
          ? "warning"
          : "outline";

  return (
    <Link href={`/ilanlar/${job.id}`} className="block">
      <div
        className={cn(
          "rounded-lg border p-3 transition-colors hover:border-foreground/20",
          job.is_urgent && "border-destructive/30",
        )}
      >
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium line-clamp-1">{job.title}</span>
              {job.is_urgent ? (
                <Badge variant="destructive" className="gap-1 shrink-0">
                  <Flame className="h-3 w-3" /> Acil
                </Badge>
              ) : null}
              <Badge variant="secondary">
                {JOB_TYPE_LABELS[job.job_type]}
              </Badge>
              <Badge variant={statusVariant}>
                {JOB_STATUS_LABELS[job.status] ?? job.status}
              </Badge>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {job.courthouse}
              </span>
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {dt.toLocaleDateString("tr-TR", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm font-semibold shrink-0">
            <Banknote className="h-4 w-4" />
            {Number(job.agreed_price).toLocaleString("tr-TR")} ₺
          </div>
        </div>
      </div>
    </Link>
  );
}
