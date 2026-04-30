"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { courthouseStatusSchema } from "@/lib/validation/job";

export type CourthouseStatusState = {
  ok?: boolean;
  error?: string;
};

export async function setCourthouseStatusAction(
  _prev: CourthouseStatusState,
  formData: FormData,
): Promise<CourthouseStatusState> {
  const parsed = courthouseStatusSchema.safeParse({
    courthouse: String(formData.get("courthouse") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Geçersiz değer" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." };

  const courthouse = parsed.data.courthouse;
  const isOnline = courthouse !== "";

  const { error } = await supabase
    .from("users")
    .update({
      is_online_at_courthouse: isOnline,
      current_courthouse: isOnline ? courthouse : null,
    })
    .eq("id", user.id);

  if (error) {
    return { error: "Konum güncellenemedi." };
  }

  // Revalidate everything: feed, panel, individual job pages all show this.
  revalidatePath("/", "layout");
  return { ok: true };
}
