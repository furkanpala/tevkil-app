"use client";

import { useTransition, useState } from "react";
import {
  Loader2,
  Star,
  CheckCircle2,
  Ban,
  Clock,
  Award,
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
import {
  acceptApplicationAction,
  rejectApplicationAction,
} from "../actions";

type Applicant = {
  id: string;
  full_name: string;
  role: "avukat" | "stajyer";
  baro_city: string;
  rating: number;
  total_jobs_done: number;
};

type Application = {
  id: string;
  status: "pending" | "accepted" | "rejected" | "withdrawn";
  message: string | null;
  created_at: string;
  applicant: Applicant | null;
};

export function ApplicantsList({
  applications,
  jobStatus,
}: {
  applications: Application[];
  jobStatus: string;
}) {
  const isOpen = jobStatus === "open";

  // Sort by rating desc, then total_jobs_done desc.
  // Pending first, then accepted, then rejected/withdrawn at the bottom.
  const sorted = [...applications].sort((a, b) => {
    const statusOrder = (s: string) =>
      s === "accepted" ? 0 : s === "pending" ? 1 : 2;
    const so = statusOrder(a.status) - statusOrder(b.status);
    if (so !== 0) return so;
    const ar = Number(a.applicant?.rating ?? 0);
    const br = Number(b.applicant?.rating ?? 0);
    if (br !== ar) return br - ar;
    return (b.applicant?.total_jobs_done ?? 0) - (a.applicant?.total_jobs_done ?? 0);
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          Başvurular{" "}
          <span className="text-muted-foreground font-normal">
            ({applications.length})
          </span>
        </CardTitle>
        <CardDescription>
          {isOpen
            ? "Başarı geçmişine göre sıralanmıştır. Kabul ettiğinizde diğer başvurular otomatik reddedilir."
            : "Bu ilan kapatılmıştır."}
        </CardDescription>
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
}: {
  application: Application;
  jobIsOpen: boolean;
}) {
  const a = application.applicant;
  const [pendingAction, setPendingAction] = useState<
    "accept" | "reject" | null
  >(null);
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!a) return null;

  const isReliable = Number(a.rating) > 4.5 && a.total_jobs_done > 10;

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
      className={
        "rounded-lg border p-3 space-y-2 " +
        (application.status === "accepted"
          ? "border-emerald-500/40 bg-emerald-500/5"
          : application.status === "rejected" ||
              application.status === "withdrawn"
            ? "opacity-60"
            : "")
      }
    >
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold">{a.full_name}</span>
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

        {jobIsOpen && application.status === "pending" ? (
          <div className="flex items-center gap-2">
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
            </Button>
          </div>
        ) : null}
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
