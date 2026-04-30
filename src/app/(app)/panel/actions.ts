"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileUpdateSchema } from "@/lib/validation/profile";

export type PanelActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

export async function updateProfileAction(
  _prev: PanelActionState,
  formData: FormData,
): Promise<PanelActionState> {
  const parsed = profileUpdateSchema.safeParse({
    full_name: formData.get("full_name"),
    baro_city: formData.get("baro_city"),
    sicil_no: formData.get("sicil_no"),
    phone: formData.get("phone"),
    iban: formData.get("iban"),
    bio: formData.get("bio"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "_");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." };

  const { bio, ...rest } = parsed.data;
  const { error } = await supabase
    .from("users")
    .update({ ...rest, bio: bio ?? null })
    .eq("id", user.id);

  if (error) {
    return { error: "Profil güncellenirken bir hata oluştu." };
  }

  revalidatePath("/panel");
  return { ok: true };
}

export async function setAvatarAction(
  _prev: PanelActionState,
  formData: FormData,
): Promise<PanelActionState> {
  const url = String(formData.get("url") ?? "").trim();
  if (!url) return { error: "Avatar URL eksik." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." };

  // Sanity check: only accept URLs from our own avatars bucket.
  const expectedPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/avatars/${user.id}/`;
  if (!url.startsWith(expectedPrefix)) {
    return { error: "Geçersiz avatar URL." };
  }

  const { error } = await supabase
    .from("users")
    .update({ avatar_url: url })
    .eq("id", user.id);

  if (error) return { error: "Avatar güncellenemedi." };

  revalidatePath("/panel");
  revalidatePath(`/profil/${user.id}`);
  return { ok: true };
}

export async function setVerificationDocumentAction(
  _prev: PanelActionState,
  formData: FormData,
): Promise<PanelActionState> {
  const path = String(formData.get("path") ?? "").trim();
  if (!path) return { error: "Dosya yolu eksik." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." };

  // Path must be inside the user's own folder — defense in depth on top
  // of the storage RLS policy.
  if (!path.startsWith(`${user.id}/`)) {
    return { error: "Geçersiz dosya yolu." };
  }

  const { error } = await supabase
    .from("users")
    .update({ verification_document_url: path })
    .eq("id", user.id);

  if (error) {
    return { error: "Belge kaydedilirken bir hata oluştu." };
  }

  revalidatePath("/panel");
  return { ok: true };
}
