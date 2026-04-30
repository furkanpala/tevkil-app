"use client";

import { useState, useTransition } from "react";
import { Camera, Loader2 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { setAvatarAction } from "./actions";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX = 2 * 1024 * 1024;

export function AvatarUpload({
  userId,
  fullName,
  avatarUrl,
}: {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [optimistic, setOptimistic] = useState<string | null>(avatarUrl);

  async function onPick(file: File) {
    setError(null);
    if (!ALLOWED.includes(file.type)) {
      setError("Sadece JPG, PNG veya WebP yüklenebilir.");
      return;
    }
    if (file.size > MAX) {
      setError("Dosya 2 MB'ı geçemez.");
      return;
    }

    start(async () => {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${userId}/avatar-${Date.now()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { contentType: file.type, upsert: true });

      if (upErr) {
        setError("Yükleme başarısız: " + upErr.message);
        return;
      }

      const { data: pub } = supabase.storage
        .from("avatars")
        .getPublicUrl(path);

      const fd = new FormData();
      fd.set("url", pub.publicUrl);
      const r = await setAvatarAction({}, fd);
      if (r.error) {
        setError(r.error);
        return;
      }
      setOptimistic(pub.publicUrl);
    });
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar src={optimistic} name={fullName} size="lg" />
      <div className="space-y-1">
        <label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={pending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onPick(file);
              e.target.value = "";
            }}
          />
          <Button type="button" variant="outline" size="sm" asChild>
            <span className="cursor-pointer">
              {pending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              {optimistic ? "Fotoğrafı Değiştir" : "Profil Fotoğrafı Yükle"}
            </span>
          </Button>
        </label>
        <p className="text-xs text-muted-foreground">
          JPG, PNG veya WebP · Maks. 2 MB
        </p>
        {error ? (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
