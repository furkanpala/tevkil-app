"use client";

import { useActionState } from "react";
import { Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BARO_CITIES } from "@/lib/data/baros";
import { JOB_TYPES, JOB_TYPE_LABELS } from "@/lib/data/job-types";
import { createJobAction, type JobActionState } from "../actions";

const initial: JobActionState = {};

export function JobForm() {
  const [state, formAction, pending] = useActionState(
    createJobAction,
    initial,
  );

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Başlık</Label>
        <Input
          id="title"
          name="title"
          placeholder="Örn: Çağlayan 3. Asliye Hukuk — 14:30 duruşma"
          required
          aria-invalid={!!state.fieldErrors?.title}
        />
        {state.fieldErrors?.title ? (
          <p className="text-sm text-destructive">{state.fieldErrors.title}</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Açıklama</Label>
        <Textarea
          id="description"
          name="description"
          rows={5}
          placeholder="Dosya numarası, müvekkil bilgisi, beklenen aksiyon vb."
          required
          aria-invalid={!!state.fieldErrors?.description}
        />
        {state.fieldErrors?.description ? (
          <p className="text-sm text-destructive">
            {state.fieldErrors.description}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="courthouse">Şehir / Adliye</Label>
          <Select name="courthouse">
            <SelectTrigger
              id="courthouse"
              aria-invalid={!!state.fieldErrors?.courthouse}
            >
              <SelectValue placeholder="Şehir seçiniz" />
            </SelectTrigger>
            <SelectContent>
              {BARO_CITIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {state.fieldErrors?.courthouse ? (
            <p className="text-sm text-destructive">
              {state.fieldErrors.courthouse}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="job_type">İş Türü</Label>
          <Select name="job_type">
            <SelectTrigger
              id="job_type"
              aria-invalid={!!state.fieldErrors?.job_type}
            >
              <SelectValue placeholder="Tür seçiniz" />
            </SelectTrigger>
            <SelectContent>
              {JOB_TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {JOB_TYPE_LABELS[t]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {state.fieldErrors?.job_type ? (
            <p className="text-sm text-destructive">
              {state.fieldErrors.job_type}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="location">Detaylı Konum</Label>
        <Input
          id="location"
          name="location"
          placeholder="Örn: Çağlayan Adliyesi 12. Asliye Hukuk Mahkemesi"
          required
          aria-invalid={!!state.fieldErrors?.location}
        />
        {state.fieldErrors?.location ? (
          <p className="text-sm text-destructive">
            {state.fieldErrors.location}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="scheduled_at">Tarih ve Saat</Label>
          <Input
            id="scheduled_at"
            name="scheduled_at"
            type="datetime-local"
            required
            aria-invalid={!!state.fieldErrors?.scheduled_at}
          />
          {state.fieldErrors?.scheduled_at ? (
            <p className="text-sm text-destructive">
              {state.fieldErrors.scheduled_at}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="agreed_price">Anlaşılan Tutar (₺)</Label>
          <Input
            id="agreed_price"
            name="agreed_price"
            type="number"
            min="1"
            step="any"
            required
            aria-invalid={!!state.fieldErrors?.agreed_price}
          />
          {state.fieldErrors?.agreed_price ? (
            <p className="text-sm text-destructive">
              {state.fieldErrors.agreed_price}
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
        <input
          id="is_urgent"
          name="is_urgent"
          type="checkbox"
          className="h-4 w-4 accent-destructive"
        />
        <Label htmlFor="is_urgent" className="cursor-pointer">
          Acil Tevkil — ilan kırmızı vurgu ile öne çıkarılır.
        </Label>
      </div>

      {state.error ? (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Send className="h-4 w-4" />
        )}
        İlanı Yayınla
      </Button>
    </form>
  );
}
