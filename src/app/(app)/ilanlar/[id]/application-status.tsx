"use client";

import { useTransition } from "react";
import { Loader2, X, CheckCircle2, Clock, Ban } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { withdrawApplicationAction } from "../actions";

type Application = {
  id: string;
  status: "pending" | "accepted" | "rejected" | "withdrawn";
  message: string | null;
  created_at: string;
};

export function ApplicationStatusCard({
  application,
}: {
  application: Application;
}) {
  const [pending, start] = useTransition();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Başvurunuz</CardTitle>
          <StatusBadge status={application.status} />
        </div>
        <CardDescription>
          {application.status === "pending"
            ? "Başvurunuz incelenmek üzere işverene iletildi."
            : application.status === "accepted"
              ? "Başvurunuz kabul edildi! Ödeme tamamlandığında iş size atanacak."
              : application.status === "rejected"
                ? "Başvurunuz reddedildi."
                : "Başvurunuzu geri çektiniz."}
        </CardDescription>
      </CardHeader>

      {application.message ? (
        <CardContent className="space-y-2">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">
            Notunuz
          </div>
          <p className="text-sm whitespace-pre-wrap">{application.message}</p>
        </CardContent>
      ) : null}

      {application.status === "pending" ? (
        <CardContent>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() =>
              start(async () => {
                await withdrawApplicationAction(application.id);
              })
            }
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <X className="h-4 w-4" />
            )}
            Başvuruyu Geri Çek
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}

function StatusBadge({ status }: { status: Application["status"] }) {
  if (status === "accepted")
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 className="h-3.5 w-3.5" /> Kabul Edildi
      </Badge>
    );
  if (status === "rejected")
    return (
      <Badge variant="destructive" className="gap-1">
        <Ban className="h-3.5 w-3.5" /> Reddedildi
      </Badge>
    );
  if (status === "withdrawn")
    return (
      <Badge variant="outline" className="gap-1">
        Geri Çekildi
      </Badge>
    );
  return (
    <Badge variant="warning" className="gap-1">
      <Clock className="h-3.5 w-3.5" /> Beklemede
    </Badge>
  );
}
