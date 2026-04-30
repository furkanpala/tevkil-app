"use client";

import { useActionState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { applyToJobAction, type JobActionState } from "../actions";

const initial: JobActionState = {};

export function ApplyForm({ jobId }: { jobId: string }) {
  const [state, formAction, pending] = useActionState(
    applyToJobAction,
    initial,
  );

  if (state.ok) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Başvurunuz alındı</CardTitle>
          <CardDescription>
            Sayfayı yenilediğinizde başvuru durumunuzu görebilirsiniz.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Bu İlana Başvur</CardTitle>
        <CardDescription>
          Kısa bir not ekleyebilirsiniz (opsiyonel).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="job_id" value={jobId} />
          <div className="space-y-2">
            <Label htmlFor="message">Not (opsiyonel)</Label>
            <Textarea
              id="message"
              name="message"
              rows={3}
              maxLength={1000}
              placeholder="Kendinizi kısaca tanıtın veya bilmemiz gereken detayları ekleyin."
              aria-invalid={!!state.fieldErrors?.message}
            />
            {state.fieldErrors?.message ? (
              <p className="text-sm text-destructive">
                {state.fieldErrors.message}
              </p>
            ) : null}
          </div>

          {state.error ? (
            <p className="text-sm text-destructive" role="alert">
              {state.error}
            </p>
          ) : null}

          <Button type="submit" disabled={pending}>
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            Başvur
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
