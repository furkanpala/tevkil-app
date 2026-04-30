"use client";

import { useActionState, useState } from "react";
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
import {
  updateProfileAction,
  type PanelActionState,
} from "./actions";
import { Loader2, Pencil, Save, X } from "lucide-react";

const initial: PanelActionState = {};

type Profile = {
  full_name: string;
  baro_city: string;
  sicil_no: string;
  phone: string;
  iban: string;
  role: "avukat" | "stajyer";
  bio: string | null;
};

export function ProfileForm({ profile }: { profile: Profile }) {
  const [editing, setEditing] = useState(false);
  const [state, formAction, pending] = useActionState(
    async (prev: PanelActionState, fd: FormData) => {
      const next = await updateProfileAction(prev, fd);
      if (next.ok) setEditing(false);
      return next;
    },
    initial,
  );

  if (!editing) {
    return (
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 text-sm">
          <Row label="Ad Soyad" value={profile.full_name} />
          <Row label="Telefon" value={profile.phone} />
          <Row label="Baro Şehri" value={profile.baro_city} />
          <Row
            label={profile.role === "stajyer" ? "Stajyer Sicil No" : "Baro Sicil No"}
            value={profile.sicil_no}
          />
          <Row label="IBAN" value={profile.iban} mono />
        </div>
        <div>
          <span className="text-xs uppercase tracking-wide text-muted-foreground">
            Hakkında
          </span>
          <p className="text-sm mt-1 whitespace-pre-wrap">
            {profile.bio || (
              <span className="text-muted-foreground italic">
                Henüz tanıtım yazısı eklemediniz.
              </span>
            )}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setEditing(true)}
        >
          <Pencil className="h-4 w-4" />
          Düzenle
        </Button>
      </div>
    );
  }

  const sicilLabel =
    profile.role === "stajyer" ? "Stajyer Sicil No" : "Baro Sicil No";

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          name="full_name"
          label="Ad Soyad"
          defaultValue={profile.full_name}
          autoComplete="name"
          error={state.fieldErrors?.full_name}
        />
        <Field
          name="phone"
          label="Telefon"
          type="tel"
          defaultValue={profile.phone}
          autoComplete="tel"
          error={state.fieldErrors?.phone}
        />
        <div className="space-y-2">
          <Label htmlFor="baro_city">Baro Şehri</Label>
          <Select name="baro_city" defaultValue={profile.baro_city}>
            <SelectTrigger
              id="baro_city"
              aria-invalid={!!state.fieldErrors?.baro_city}
            >
              <SelectValue placeholder="Seçiniz" />
            </SelectTrigger>
            <SelectContent>
              {BARO_CITIES.map((city) => (
                <SelectItem key={city} value={city}>
                  {city}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {state.fieldErrors?.baro_city ? (
            <p className="text-sm text-destructive">
              {state.fieldErrors.baro_city}
            </p>
          ) : null}
        </div>
        <Field
          name="sicil_no"
          label={sicilLabel}
          defaultValue={profile.sicil_no}
          error={state.fieldErrors?.sicil_no}
        />
      </div>
      <Field
        name="iban"
        label="IBAN"
        defaultValue={profile.iban}
        error={state.fieldErrors?.iban}
      />

      <div className="space-y-2">
        <Label htmlFor="bio">Hakkında (opsiyonel)</Label>
        <Textarea
          id="bio"
          name="bio"
          rows={4}
          maxLength={1000}
          defaultValue={profile.bio ?? ""}
          placeholder="Uzmanlık alanlarınız, deneyiminiz, çalıştığınız adliyeler vb."
          aria-invalid={!!state.fieldErrors?.bio}
        />
        {state.fieldErrors?.bio ? (
          <p className="text-sm text-destructive">{state.fieldErrors.bio}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Profil sayfanızda diğer kullanıcılara görünecek.
          </p>
        )}
      </div>

      {state.error ? (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      ) : null}

      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Kaydet
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setEditing(false)}
          disabled={pending}
        >
          <X className="h-4 w-4" />
          İptal
        </Button>
      </div>
    </form>
  );
}

function Row({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex flex-col">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className={mono ? "font-mono" : ""}>{value || "-"}</span>
    </div>
  );
}

function Field({
  name,
  label,
  error,
  ...rest
}: {
  name: string;
  label: string;
  error?: string;
} & Omit<React.ComponentProps<"input">, "name">) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} aria-invalid={!!error} required {...rest} />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
