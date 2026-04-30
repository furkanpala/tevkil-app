import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus, MapPin, Calendar, Banknote, Flame } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { JOB_TYPES, JOB_TYPE_LABELS, type JobType } from "@/lib/data/job-types";
import { BARO_CITIES, BARO_CITY_SET } from "@/lib/data/baros";
import { cn } from "@/lib/utils";

export const metadata = { title: "İlanlar | Avukat Tevkil" };

type Filters = {
  courthouse?: string;
  type?: JobType;
  urgent?: boolean;
};

export default async function JobsListPage({
  searchParams,
}: {
  searchParams: Promise<{
    courthouse?: string;
    type?: string;
    urgent?: string;
  }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const sp = await searchParams;
  const filters: Filters = {
    courthouse:
      sp.courthouse && BARO_CITY_SET.has(sp.courthouse)
        ? sp.courthouse
        : undefined,
    type: (JOB_TYPES as readonly string[]).includes(sp.type ?? "")
      ? (sp.type as JobType)
      : undefined,
    urgent: sp.urgent === "true",
  };

  const { data: profile } = await supabase
    .from("users")
    .select(
      "role, verification_status, is_online_at_courthouse, current_courthouse",
    )
    .eq("id", user.id)
    .single();

  const canPost =
    profile?.role === "avukat" && profile?.verification_status === "verified";

  // Build the filtered feed.
  let feed = supabase
    .from("jobs")
    .select(
      "id, title, description, courthouse, location, job_type, scheduled_at, is_urgent, agreed_price, status, created_at",
    )
    .eq("status", "open")
    .order("is_urgent", { ascending: false })
    .order("scheduled_at", { ascending: true })
    .limit(50);

  if (filters.courthouse) feed = feed.eq("courthouse", filters.courthouse);
  if (filters.type) feed = feed.eq("job_type", filters.type);
  if (filters.urgent) feed = feed.eq("is_urgent", true);

  const { data: jobs } = await feed;

  // Spotlight: urgent jobs at the user's current courthouse.
  let spotlight: typeof jobs = null;
  if (
    profile?.is_online_at_courthouse &&
    profile.current_courthouse &&
    !filters.courthouse
  ) {
    const { data } = await supabase
      .from("jobs")
      .select(
        "id, title, description, courthouse, location, job_type, scheduled_at, is_urgent, agreed_price, status, created_at",
      )
      .eq("status", "open")
      .eq("courthouse", profile.current_courthouse)
      .eq("is_urgent", true)
      .order("scheduled_at", { ascending: true })
      .limit(5);
    spotlight = data;
  }

  return (
    <main className="mx-auto max-w-6xl w-full px-4 py-10 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">İlanlar</h1>
          <p className="text-sm text-muted-foreground">
            Açık tevkil ilanlarına göz atın ve başvurun.
          </p>
        </div>
        {canPost ? (
          <Button asChild>
            <Link href="/ilanlar/yeni">
              <Plus className="h-4 w-4" />
              Yeni İlan
            </Link>
          </Button>
        ) : null}
      </div>

      {profile && profile.verification_status !== "verified" ? (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm">
          Hesabınız henüz doğrulanmadı. İlan oluşturmak ve başvurmak için{" "}
          <Link href="/panel" className="font-semibold underline">
            panelden belgenizi yükleyin
          </Link>
          .
        </div>
      ) : null}

      <FilterBar filters={filters} />

      {spotlight && spotlight.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-emerald-600" />
            <h2 className="text-lg font-semibold">
              Bulunduğunuz adliyedeki acil ilanlar — {profile?.current_courthouse}
            </h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {spotlight.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Tüm Açık İlanlar</h2>
        {!jobs || jobs.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Henüz ilan yok</CardTitle>
              <CardDescription>
                Filtrelerinize uygun açık ilan bulunamadı.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {jobs.map((j) => (
              <JobCard key={j.id} job={j} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function FilterBar({ filters }: { filters: Filters }) {
  function buildHref(patch: Partial<Filters>) {
    const next = { ...filters, ...patch };
    const params = new URLSearchParams();
    if (next.courthouse) params.set("courthouse", next.courthouse);
    if (next.type) params.set("type", next.type);
    if (next.urgent) params.set("urgent", "true");
    const qs = params.toString();
    return qs ? `/ilanlar?${qs}` : "/ilanlar";
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
      <span className="text-xs uppercase tracking-wide text-muted-foreground mr-2">
        Tür:
      </span>
      <Link href={buildHref({ type: undefined })}>
        <Badge variant={filters.type ? "outline" : "default"}>Tümü</Badge>
      </Link>
      {JOB_TYPES.map((t) => (
        <Link key={t} href={buildHref({ type: t })}>
          <Badge variant={filters.type === t ? "default" : "outline"}>
            {JOB_TYPE_LABELS[t]}
          </Badge>
        </Link>
      ))}

      <span className="mx-2 h-4 w-px bg-border" />

      <Link href={buildHref({ urgent: !filters.urgent })}>
        <Badge
          variant={filters.urgent ? "destructive" : "outline"}
          className="gap-1"
        >
          <Flame className="h-3 w-3" />
          {filters.urgent ? "Sadece Acil" : "Acil Filtresi"}
        </Badge>
      </Link>

      <span className="mx-2 h-4 w-px bg-border" />

      <span className="text-xs uppercase tracking-wide text-muted-foreground mr-1">
        Şehir:
      </span>
      <CityFilter selected={filters.courthouse} buildHref={buildHref} />
    </div>
  );
}

function CityFilter({
  selected,
  buildHref,
}: {
  selected?: string;
  buildHref: (p: Partial<Filters>) => string;
}) {
  return (
    <details className="relative">
      <summary className="list-none cursor-pointer">
        <Badge variant={selected ? "default" : "outline"}>
          {selected ?? "Tüm Şehirler"}
        </Badge>
      </summary>
      <div className="absolute z-20 mt-2 max-h-72 w-56 overflow-y-auto rounded-md border bg-background p-2 shadow-lg">
        <Link
          href={buildHref({ courthouse: undefined })}
          className="block rounded px-2 py-1 text-sm hover:bg-accent"
        >
          Tüm Şehirler
        </Link>
        {BARO_CITIES.map((c) => (
          <Link
            key={c}
            href={buildHref({ courthouse: c })}
            className={cn(
              "block rounded px-2 py-1 text-sm hover:bg-accent",
              c === selected && "bg-accent font-semibold",
            )}
          >
            {c}
          </Link>
        ))}
      </div>
    </details>
  );
}

function JobCard({
  job,
}: {
  job: {
    id: string;
    title: string;
    description: string;
    courthouse: string;
    location: string;
    job_type: JobType;
    scheduled_at: string;
    is_urgent: boolean;
    agreed_price: number;
  };
}) {
  const dt = new Date(job.scheduled_at);
  return (
    <Link href={`/ilanlar/${job.id}`} className="block">
      <Card
        className={cn(
          "h-full transition-colors hover:border-foreground/20",
          job.is_urgent && "border-destructive/50 bg-destructive/5",
        )}
      >
        <CardHeader>
          <div className="flex items-start justify-between gap-2">
            <CardTitle className="text-base leading-snug">
              {job.title}
            </CardTitle>
            {job.is_urgent ? (
              <Badge variant="destructive" className="gap-1 shrink-0">
                <Flame className="h-3 w-3" />
                Acil
              </Badge>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{JOB_TYPE_LABELS[job.job_type]}</Badge>
            <Badge variant="outline">{job.courthouse}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p className="line-clamp-2 text-muted-foreground">
            {job.description}
          </p>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5" />
            <span className="line-clamp-1">{job.location}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              {dt.toLocaleString("tr-TR", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
            <span className="flex items-center gap-1 font-semibold">
              <Banknote className="h-4 w-4" />
              {Number(job.agreed_price).toLocaleString("tr-TR")} ₺
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
