"use client";

import Link from "next/link";
import { useTransition, useState, useMemo } from "react";
import {
  Loader2,
  Star,
  CheckCircle2,
  Ban,
  Clock,
  Award,
  Banknote,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  acceptApplicationAction,
  rejectApplicationAction,
} from "../actions";

type Applicant = {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: "avukat" | "stajyer";
  baro_city: string;
  rating: number;
  total_jobs_done: number;
};

type Application = {
  id: string;
  status: "pending" | "accepted" | "rejected" | "withdrawn";
  message: string | null;
  proposed_price: number | null;
  created_at: string;
  applicant: Applicant | null;
};

const SORTS = {
  default: "Önerilen sıralama",
  rating: "En yüksek puan",
  jobs: "En çok iş tamamlayan",
  newest: "En yeni başvuru",
  price_low: "En düşük teklif",
  price_high: "En yüksek teklif",
} as const;

type SortKey = keyof typeof SORTS;

export function ApplicantsList({
  applications,
  jobStatus,
  listedPrice,
}: {
  applications: Application[];
  jobStatus: string;
  listedPrice: number;
}) {
  const [sort, setSort] = useState<SortKey>("default");
  const isOpen = jobStatus === "open";

  const sorted = useMemo(() => {
    const arr = [...applications];

    // Helper to bring open/relevant statuses to the top regardless of sort.
    const statusWeight = (s: string) =>
      s === "accepted" ? 0 : s === "pending" ? 1 : 2;

    arr.sort((a, b) => {
      const sw = statusWeight(a.status) - statusWeight(b.status);
      if (sw !== 0) return sw;

      const ar = Number(a.applicant?.rating ?? 0);
      const br = Number(b.applicant?.rating ?? 0);
      const aj = a.applicant?.total_jobs_done ?? 0;
      const bj = b.applicant?.total_jobs_done ?? 0;
      const ap = a.proposed_price ?? listedPrice;
      const bp = b.proposed_price ?? listedPrice;
      const ad = new Date(a.created_at).getTime();
      const bd = new Date(b.created_at).getTime();

      switch (sort) {
        case "rating":
          if (br !== ar) return br - ar;
          return bj - aj;
        case "jobs":
          if (bj !== aj) return bj - aj;
          return br - ar;
        case "newest":
          return bd - ad;
        case "price_low":
          return ap - bp;
        case "price_high":
          return bp - ap;
        default:
          if (br !== ar) return br - ar;
          return bj - aj;
      }
    });

    return arr;
  }, [applications, sort, listedPrice]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <CardTitle className="text-base">
              Başvurular{" "}
              <span className="text-muted-foreground font-normal">
                ({applications.length})
              </span>
            </CardTitle>
            <CardDescription>
              {isOpen
                ? "Kabul ettiğinizde diğer başvurular otomatik reddedilir."
                : "Bu ilan kapatılmıştır."}
            </CardDescription>
          </div>
          <div className="min-w-[200px]">
            <Select
              value={sort}
              onValueChange={(v) => setSort(v as SortKey)}
            >
              <SelectTrigger className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(SORTS).map(([k, label]) => (
                  <SelectItem key={k} value={k}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {sorted.length === 0 ? (
          <p className="text-sm text-muted-foreground">Henüz başvuru yok.</p>
        ) : (
          sorted.map((app) => (
            <ApplicantRow
              key={app.id}
              application={app}
              jobIsOpen={isOpen}
              listedPrice={listedPrice}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}

function ApplicantRow({
  application,
  jobIsOpen,
  listedPrice,
}: {
  application: Application;
  jobIsOpen: boolean;
  listedPrice: number;
}) {
  const a = application.applicant;
  const [pendingAction, setPendingAction] = useState<
    "accept" | "reject" | null
  >(null);
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!a) return null;

  const isReliable = Number(a.rating) > 4.5 && a.total_jobs_done > 10;
  const offerDiff =
    application.proposed_price !== null &&
    application.proposed_price !== listedPrice;

  function accept() {
    setError(null);
    setPendingAction("accept");
    start(async () => {
      const r = await acceptApplicationAction(application.id);
      if ("error" in r && r.error) setError(r.error);
      setPendingAction(null);
    });
  }

  function reject() {
    setError(null);
    setPendingAction("reject");
    start(async () => {
      const r = await rejectApplicationAction(application.id);
      if ("error" in r && r.error) setError(r.error);
      setPendingAction(null);
    });
  }

  return (
    <div
      className={cn(
        "rounded-lg border p-3 space-y-2",
        application.status === "accepted" &&
          "border-emerald-500/40 bg-emerald-500/5",
        (application.status === "rejected" ||
          application.status === "withdrawn") &&
          "opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <Link
          href={`/profil/${a.id}`}
          className="flex items-start gap-3 group min-w-0"
        >
          <Avatar src={a.avatar_url} name={a.full_name} size="md" />
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold group-hover:underline">
                {a.full_name}
              </span>
              <Badge variant="secondary">
                {a.role === "stajyer" ? "Stajyer" : "Avukat"}
              </Badge>
              <Badge variant="outline">{a.baro_city}</Badge>
              {isReliable ? (
                <Badge variant="success" className="gap-1">
                  <Award className="h-3 w-3" /> Güvenilir
                </Badge>
              ) : null}
              <ApplicationStatusBadge status={application.status} />
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {Number(a.rating).toFixed(2)}
              </span>
              <span>{a.total_jobs_done} iş</span>
              <span>
                {new Date(application.created_at).toLocaleString("tr-TR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </span>
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-2 ml-auto">
          {offerDiff ? (
            <div className="text-right">
              <div className="flex items-center gap-1 text-sm font-semibold text-amber-700 dark:text-amber-400">
                <Banknote className="h-4 w-4" />
                {Number(application.proposed_price).toLocaleString("tr-TR")} ₺
              </div>
              <div className="text-xs text-muted-foreground">
                Listelenen:{" "}
                <span className="line-through">
                  {Number(listedPrice).toLocaleString("tr-TR")} ₺
                </span>
              </div>
            </div>
          ) : null}

          {jobIsOpen && application.status === "pending" ? (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={reject}
                disabled={pendingAction !== null}
              >
                {pendingAction === "reject" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                Reddet
              </Button>
              <Button
                size="sm"
                onClick={accept}
                disabled={pendingAction !== null}
              >
                {pendingAction === "accept" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                Kabul Et
                {offerDiff ? (
                  <span className="ml-1 opacity-80">
                    ({Number(application.proposed_price).toLocaleString("tr-TR")} ₺)
                  </span>
                ) : null}
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {application.message ? (
        <p className="text-sm whitespace-pre-wrap rounded bg-muted/40 p-2">
          {application.message}
        </p>
      ) : null}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ApplicationStatusBadge({
  status,
}: {
  status: Application["status"];
}) {
  if (status === "accepted")
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 className="h-3 w-3" /> Kabul
      </Badge>
    );
  if (status === "rejected")
    return (
      <Badge variant="destructive" className="gap-1">
        <Ban className="h-3 w-3" /> Red
      </Badge>
    );
  if (status === "withdrawn")
    return <Badge variant="outline">Geri Çekildi</Badge>;
  return (
    <Badge variant="warning" className="gap-1">
      <Clock className="h-3 w-3" /> Bekliyor
    </Badge>
  );
}
