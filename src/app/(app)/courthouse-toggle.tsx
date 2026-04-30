"use client";

import { useState, useTransition } from "react";
import { MapPin, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BARO_CITIES } from "@/lib/data/baros";
import { setCourthouseStatusAction } from "./actions";

export function CourthouseToggle({
  isOnline,
  city,
}: {
  isOnline: boolean;
  city: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(courthouse: string) {
    const fd = new FormData();
    fd.set("courthouse", courthouse);
    startTransition(async () => {
      await setCourthouseStatusAction({}, fd);
      setOpen(false);
    });
  }

  if (isOnline && city) {
    return (
      <div className="flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 pl-2.5 pr-1 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
        </span>
        <span className="hidden sm:inline">Adliyede:&nbsp;</span>
        <span className="font-semibold">{city}</span>
        <button
          type="button"
          onClick={() => submit("")}
          disabled={pending}
          aria-label="Konumu kapat"
          className="ml-1 rounded-full p-0.5 hover:bg-emerald-500/20 disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <X className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <MapPin className="h-4 w-4" />
        <span className="hidden sm:inline">Adliyede misin?</span>
        <span className="sm:hidden">Adliye</span>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Select onValueChange={submit} disabled={pending}>
        <SelectTrigger className="h-9 w-[180px]">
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
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(false)}
        disabled={pending}
        aria-label="İptal"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
