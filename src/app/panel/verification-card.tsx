"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, AlertTriangle, Clock, Upload, Loader2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createClient } from "@/lib/supabase/client";
import { setVerificationDocumentAction } from "./actions";

type Status = "pending" | "verified" | "rejected";

const ALLOWED_MIME = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const MAX_BYTES = 10 * 1024 * 1024; // 10 MB — must match storage bucket limit.

export function VerificationCard({
  userId,
  status,
  rejectionReason,
  hasDocument,
  role,
}: {
  userId: string;
  status: Status;
  rejectionReason: string | null;
  hasDocument: boolean;
  role: "avukat" | "stajyer";
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [justUploaded, setJustUploaded] = useState(false);

  async function handleUpload(file: File) {
    setError(null);
    if (!ALLOWED_MIME.includes(file.type)) {
      setError("Sadece JPG, PNG, WebP veya PDF kabul edilir.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Dosya boyutu 10 MB'ı geçemez.");
      return;
    }

    startTransition(async () => {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "bin";
      const path = `${userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("verification-documents")
        .upload(path, file, { contentType: file.type, upsert: false });

      if (uploadError) {
        setError("Yükleme başarısız: " + uploadError.message);
        return;
      }

      const fd = new FormData();
      fd.set("path", path);
      const result = await setVerificationDocumentAction({}, fd);

      if (result.error) {
        setError(result.error);
        return;
      }
      setJustUploaded(true);
    });
  }

  const docLabel =
    role === "stajyer"
      ? "Stajyer Avukat Kimlik Belgesi"
      : "Avukat Kimlik Belgesi";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Hesap Doğrulama</CardTitle>
          <StatusBadge status={status} />
        </div>
        <CardDescription>
          {status === "verified"
            ? "Hesabınız doğrulandı. İlan oluşturabilir ve başvurabilirsiniz."
            : status === "rejected"
              ? "Belgeniz reddedildi. Lütfen geçerli bir belge ile tekrar yükleyin."
              : hasDocument || justUploaded
                ? "Belgeniz incelenmek üzere tarafımıza iletildi. En kısa sürede sonuçlandırılacaktır."
                : "Platformu tam kullanabilmek için avukatlık belgenizi yükleyin."}
        </CardDescription>
      </CardHeader>

      {status !== "verified" && (
        <CardContent className="space-y-3">
          {status === "rejected" && rejectionReason ? (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <span className="font-medium">Red Sebebi: </span>
              {rejectionReason}
            </div>
          ) : null}

          <label className="block">
            <span className="sr-only">{docLabel}</span>
            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              disabled={pending}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleUpload(file);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              asChild
            >
              <span className="cursor-pointer">
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {hasDocument || justUploaded
                  ? "Belgeyi Değiştir"
                  : `${docLabel} Yükle`}
              </span>
            </Button>
          </label>

          <p className="text-xs text-muted-foreground">
            Kabul edilen formatlar: JPG, PNG, WebP, PDF · Maksimum 10 MB
          </p>

          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </CardContent>
      )}
    </Card>
  );
}

function StatusBadge({ status }: { status: Status }) {
  if (status === "verified") {
    return (
      <Badge variant="success" className="gap-1">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Doğrulandı
      </Badge>
    );
  }
  if (status === "rejected") {
    return (
      <Badge variant="destructive" className="gap-1">
        <AlertTriangle className="h-3.5 w-3.5" />
        Reddedildi
      </Badge>
    );
  }
  return (
    <Badge variant="warning" className="gap-1">
      <Clock className="h-3.5 w-3.5" />
      İncelemede
    </Badge>
  );
}

// Form children inside <Button asChild> need to render a single child.
// We're using a span+label combo above, so this is fine.
