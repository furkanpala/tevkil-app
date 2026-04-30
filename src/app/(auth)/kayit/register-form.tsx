"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { signUpAction, type ActionState } from "../actions";
import { ROLES, type Role } from "@/lib/validation/auth";
import { BARO_CITIES } from "@/lib/data/baros";
import { Loader2 } from "lucide-react";

const initial: ActionState = {};

const ROLE_LABELS: Record<Role, string> = {
  avukat: "Avukat",
  stajyer: "Stajyer Avukat",
};

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(signUpAction, initial);
  const [role, setRole] = useState<Role>("avukat");

  const sicilLabel =
    role === "avukat" ? "Baro Sicil No" : "Stajyer Sicil No";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="role" value={role} />

      <div className="space-y-2">
        <Label>Rolünüz</Label>
        <div
          className="grid grid-cols-2 gap-2 rounded-md border p-1"
          role="radiogroup"
          aria-label="Rol seçimi"
        >
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={role === r}
              onClick={() => setRole(r)}
              className={cn(
                "h-9 rounded-sm text-sm font-medium transition-colors",
                role === r
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent hover:text-accent-foreground",
              )}
            >
              {ROLE_LABELS[r]}
            </button>
          ))}
        </div>
      </div>

      <Field
        name="full_name"
        label="Ad Soyad"
        autoComplete="name"
        error={state.fieldErrors?.full_name}
      />

      <Field
        name="email"
        type="email"
        label="E-posta"
        autoComplete="email"
        error={state.fieldErrors?.email}
      />

      <Field
        name="password"
        type="password"
        label="Şifre"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        hint="En az 8 karakter"
      />

      <Field
        name="phone"
        type="tel"
        label="Telefon"
        autoComplete="tel"
        placeholder="05XXXXXXXXX"
        error={state.fieldErrors?.phone}
      />

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="baro_city">Baro Şehri</Label>
          <Select name="baro_city">
            <SelectTrigger id="baro_city" aria-invalid={!!state.fieldErrors?.baro_city}>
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
          error={state.fieldErrors?.sicil_no}
        />
      </div>

      <Field
        name="iban"
        label="IBAN (Ödeme alacağınız hesap)"
        placeholder="TR.. .... .... .... .... .... ..."
        error={state.fieldErrors?.iban}
      />

      {state.error ? (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      ) : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        Hesap Oluştur
      </Button>
    </form>
  );
}

function Field({
  name,
  label,
  error,
  hint,
  ...rest
}: {
  name: string;
  label: string;
  error?: string;
  hint?: string;
} & Omit<React.ComponentProps<"input">, "name">) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} aria-invalid={!!error} required {...rest} />
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
