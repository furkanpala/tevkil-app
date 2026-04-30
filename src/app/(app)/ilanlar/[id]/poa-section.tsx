"use client";

import { useState, useTransition } from "react";
import {
  FileText,
  Upload,
  Download,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import {
  setPowerOfAttorneyAction,
  getPowerOfAttorneySignedUrlAction,
} from "../actions";

const ALLOWED = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const MAX = 10 * 1024 * 1024;

export function PoASection({
  jobId,
  isEmployer,
  hasDocument,
}: {
  jobId: string;
  isEmployer: boolean;
  hasDocument: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(hasDocument);

  async function upload(file: File) {
    setError(null);
    if (!ALLOWED.includes(file.type)) {
      setError("Sadece JPG, PNG, WebP veya PDF kabul edilir.");
      return;
    }
    if (file.size > MAX) {
      setError("Dosya 10 MB'ı geçemez.");
      return;
    }

    start(async () => {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "bin";
      const path = `${jobId}/yetki-belgesi-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("job-documents")
        .upload(path, file, { contentType: file.type, upsert: false });

      if (upErr) {
        setError("Yükleme başarısız: " + upErr.message);
        return;
      }

      const r = await setPowerOfAttorneyAction(jobId, path);
      if ("error" in r && r.error) {
        setError(r.error);
        return;
      }
      setUploaded(true);
    });
  }

  async function download() {
    setError(null);
    start(async () => {
      const r = await getPowerOfAttorneySignedUrlAction(jobId);
      if ("error" in r) {
        setError(r.error);
        return;
      }
      window.open(r.url, "_blank", "noopener,noreferrer");
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Yetki Belgesi
          </CardTitle>
          {uploaded ? (
            <span className="text-xs text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> Yüklendi
            </span>
          ) : null}
        </div>
        <CardDescription>
          {isEmployer
            ? "Seçilen avukat için yetki belgesini yükleyin. Belge yalnızca seçilen avukat tarafından görüntülenebilir."
            : uploaded
              ? "İşveren yetki belgesini yükledi. Aşağıdan indirebilirsiniz."
              : "İşveren henüz yetki belgesini yüklemedi."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {isEmployer ? (
          <label>
            <input
              type="file"
              className="hidden"
              accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
              disabled={pending}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
            <Button
              type="button"
              variant={uploaded ? "outline" : "default"}
              size="sm"
              disabled={pending}
              asChild
            >
              <span className="cursor-pointer">
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {uploaded ? "Belgeyi Değiştir" : "Yetki Belgesi Yükle"}
              </span>
            </Button>
          </label>
        ) : uploaded ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={download}
            disabled={pending}
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Belgeyi İndir
          </Button>
        ) : null}

        {isEmployer ? (
          <p className="text-xs text-muted-foreground">
            JPG, PNG, WebP veya PDF · Maks. 10 MB
          </p>
        ) : null}

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
