"use client";

import { useActionState, useState } from "react";
import { Loader2, Send, Banknote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export function ApplyForm({
  jobId,
  listedPrice,
}: {
  jobId: string;
  listedPrice: number;
}) {
  const [state, formAction, pending] = useActionState(
    applyToJobAction,
    initial,
  );
  const [counter, setCounter] = useState(false);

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
          Listelenen tutar:{" "}
          <span className="font-semibold text-foreground">
            {Number(listedPrice).toLocaleString("tr-TR")} ₺
          </span>
          . İsterseniz farklı bir tutar teklif edebilirsiniz.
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

          {!counter ? (
            <button
              type="button"
              onClick={() => setCounter(true)}
              className="text-sm underline text-muted-foreground hover:text-foreground"
            >
              Farklı bir tutar teklif et (pazarlık)
            </button>
          ) : (
            <div className="space-y-2 rounded-md border p-3">
              <Label
                htmlFor="proposed_price"
                className="flex items-center gap-1"
              >
                <Banknote className="h-4 w-4" /> Teklif ettiğiniz tutar (₺)
              </Label>
              <Input
                id="proposed_price"
                name="proposed_price"
                type="number"
                min="1"
                step="any"
                placeholder={String(listedPrice)}
                aria-invalid={!!state.fieldErrors?.proposed_price}
              />
              {state.fieldErrors?.proposed_price ? (
                <p className="text-sm text-destructive">
                  {state.fieldErrors.proposed_price}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Boş bırakırsanız listelenen tutar üzerinden başvurursunuz.
                </p>
              )}
              <button
                type="button"
                onClick={() => setCounter(false)}
                className="text-xs underline text-muted-foreground hover:text-foreground"
              >
                Vazgeç
              </button>
            </div>
          )}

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
