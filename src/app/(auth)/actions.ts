"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signInSchema, signUpSchema } from "@/lib/validation/auth";

export type ActionState = {
  error?: string;
  fieldErrors?: Record<string, string>;
};

export async function signInAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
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
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return { error: "E-posta veya şifre hatalı." };
  }

  const next = (formData.get("next") as string) || "/panel";
  redirect(next);
}

export async function signUpAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = signUpSchema.safeParse({
    role: formData.get("role"),
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
    baro_city: formData.get("baro_city"),
    sicil_no: formData.get("sicil_no"),
    phone: formData.get("phone"),
    iban: formData.get("iban"),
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
  const { role, full_name, email, password, baro_city, sicil_no, phone, iban } =
    parsed.data;

  // Profile metadata is stored on auth.users.raw_user_meta_data.
  // Phase 2 will add a trigger that mirrors this into a public.users row
  // with RLS policies.
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role, full_name, baro_city, sicil_no, phone, iban },
    },
  });

  if (error) {
    if (error.message.toLowerCase().includes("registered")) {
      return { error: "Bu e-posta zaten kayıtlı." };
    }
    return { error: "Kayıt sırasında bir hata oluştu. Lütfen tekrar deneyin." };
  }

  redirect("/panel");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/giris");
}
