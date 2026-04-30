"use client";

import { useState, useTransition } from "react";
import { Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cancelJobAction } from "../actions";

export function CancelJobButton({
  jobId,
  hasSelectedApplicant,
}: {
  jobId: string;
  hasSelectedApplicant: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onClick() {
    const msg = hasSelectedApplicant
      ? "Bu ilanda seçilmiş bir avukat var. Yine de iptal etmek istediğinize emin misiniz?"
      : "İlanı iptal etmek istediğinize emin misiniz?";
    if (!confirm(msg)) return;

    setError(null);
    start(async () => {
      const r = await cancelJobAction(jobId);
      if ("error" in r && r.error) setError(r.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onClick}
        disabled={pending}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <X className="h-4 w-4" />
        )}
        İlanı İptal Et
      </Button>
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
