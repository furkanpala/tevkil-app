"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { applyToJobSchema, createJobSchema } from "@/lib/validation/job";

export type JobActionState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
};

export async function createJobAction(
  _prev: JobActionState,
  formData: FormData,
): Promise<JobActionState> {
  const parsed = createJobSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    courthouse: formData.get("courthouse"),
    location: formData.get("location"),
    job_type: formData.get("job_type"),
    scheduled_at: formData.get("scheduled_at"),
    is_urgent: formData.get("is_urgent") === "on",
    agreed_price: Number(formData.get("agreed_price")),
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

  const { data, error } = await supabase
    .from("jobs")
    .insert({
      employer_id: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      courthouse: parsed.data.courthouse,
      location: parsed.data.location,
      job_type: parsed.data.job_type,
      scheduled_at: new Date(parsed.data.scheduled_at).toISOString(),
      is_urgent: parsed.data.is_urgent,
      agreed_price: parsed.data.agreed_price,
    })
    .select("id")
    .single();

  if (error || !data) {
    // The DB trigger raises a Turkish exception if the user isn't a
    // verified avukat — surface that directly to the user.
    return { error: error?.message ?? "İlan oluşturulamadı." };
  }

  revalidatePath("/ilanlar");
  redirect(`/ilanlar/${data.id}`);
}

export async function applyToJobAction(
  _prev: JobActionState,
  formData: FormData,
): Promise<JobActionState> {
  const parsed = applyToJobSchema.safeParse({
    job_id: formData.get("job_id"),
    message: formData.get("message"),
    proposed_price: formData.get("proposed_price") ?? undefined,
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

  const { error } = await supabase.from("applications").insert({
    job_id: parsed.data.job_id,
    applicant_id: user.id,
    message: parsed.data.message ?? null,
    proposed_price: parsed.data.proposed_price,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "Bu ilana zaten başvurdunuz." };
    }
    return { error: error.message };
  }

  revalidatePath(`/ilanlar/${parsed.data.job_id}`);
  return { ok: true };
}

export async function withdrawApplicationAction(applicationId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." } as const;

  const { data, error } = await supabase
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", applicationId)
    .eq("applicant_id", user.id)
    .select("job_id")
    .single();

  if (error || !data) {
    return { error: "Başvuru geri çekilemedi." } as const;
  }

  revalidatePath(`/ilanlar/${data.job_id}`);
  return { ok: true } as const;
}

export async function acceptApplicationAction(applicationId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." } as const;

  // Atomic: marks one accepted, all others rejected, advances job
  // to pending_payment. Authorization is checked inside the RPC.
  const { error } = await supabase.rpc("accept_application", {
    p_application_id: applicationId,
  });

  if (error) {
    return { error: error.message } as const;
  }

  // We don't know the job_id without an extra query — revalidate ilanlar
  // root to be safe.
  revalidatePath("/ilanlar", "layout");
  return { ok: true } as const;
}

export async function setPowerOfAttorneyAction(jobId: string, path: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." } as const;

  if (!path.startsWith(`${jobId}/`)) {
    return { error: "Geçersiz dosya yolu." } as const;
  }

  // RLS gate: only the employer of this job can update it. The
  // jobs_protect_locked_columns trigger allows updates to
  // power_of_attorney_url since that column isn't in the locked set.
  const { data, error } = await supabase
    .from("jobs")
    .update({ power_of_attorney_url: path })
    .eq("id", jobId)
    .eq("employer_id", user.id)
    .select("id")
    .single();

  if (error || !data) {
    return { error: "Belge kaydedilemedi." } as const;
  }

  revalidatePath(`/ilanlar/${jobId}`);
  return { ok: true } as const;
}

export async function getPowerOfAttorneySignedUrlAction(
  jobId: string,
): Promise<{ url: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." };

  const { data: job } = await supabase
    .from("jobs")
    .select("power_of_attorney_url, employer_id, selected_applicant_id")
    .eq("id", jobId)
    .maybeSingle();

  if (!job?.power_of_attorney_url) return { error: "Belge bulunamadı." };
  if (
    job.employer_id !== user.id &&
    job.selected_applicant_id !== user.id
  ) {
    return { error: "Bu belgeye erişim yetkiniz yok." };
  }

  const { data, error } = await supabase.storage
    .from("job-documents")
    .createSignedUrl(job.power_of_attorney_url, 60 * 5); // 5 min

  if (error || !data) return { error: "Bağlantı oluşturulamadı." };
  return { url: data.signedUrl };
}

export async function cancelJobAction(jobId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." } as const;

  const { data, error } = await supabase
    .from("jobs")
    .update({ status: "cancelled" })
    .eq("id", jobId)
    .eq("employer_id", user.id)
    .in("status", ["open", "pending_payment", "assigned"])
    .select("id")
    .single();

  if (error || !data) {
    return { error: "İlan iptal edilemedi." } as const;
  }

  revalidatePath(`/ilanlar/${jobId}`);
  revalidatePath("/ilanlar");
  return { ok: true } as const;
}

export async function sendMessageAction(input: {
  jobId: string;
  body?: string;
  filePath?: string;
  fileName?: string;
  fileMime?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." } as const;

  const body = input.body?.trim();
  if (!body && !input.filePath) {
    return { error: "Mesaj veya dosya gerekli." } as const;
  }
  if (body && body.length > 4000) {
    return { error: "Mesaj en fazla 4000 karakter olabilir." } as const;
  }
  if (input.filePath && !input.filePath.startsWith(`${input.jobId}/`)) {
    return { error: "Geçersiz dosya yolu." } as const;
  }

  // RLS gates this insert (only employer or selected applicant of the
  // job can send). We don't pre-validate role here — RLS rejection is
  // surfaced as an error below.
  const { data, error } = await supabase
    .from("messages")
    .insert({
      job_id: input.jobId,
      sender_id: user.id,
      body: body || null,
      file_path: input.filePath ?? null,
      file_name: input.fileName ?? null,
      file_mime: input.fileMime ?? null,
    })
    .select(
      "id, job_id, sender_id, body, file_path, file_name, file_mime, created_at",
    )
    .single();

  if (error || !data) {
    return { error: error?.message ?? "Mesaj gönderilemedi." } as const;
  }

  return { ok: true, message: data } as const;
}

export async function getMessageFileSignedUrlAction(
  jobId: string,
  filePath: string,
): Promise<{ url: string } | { error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." };

  if (!filePath.startsWith(`${jobId}/`)) {
    return { error: "Geçersiz dosya yolu." };
  }

  // RLS on storage.objects already gates this — but a quick pre-check
  // against the job ensures we don't generate URLs for unrelated jobs.
  const { data: job } = await supabase
    .from("jobs")
    .select("employer_id, selected_applicant_id")
    .eq("id", jobId)
    .maybeSingle();

  if (
    !job ||
    (job.employer_id !== user.id &&
      job.selected_applicant_id !== user.id)
  ) {
    return { error: "Bu dosyaya erişim yetkiniz yok." };
  }

  const { data, error } = await supabase.storage
    .from("job-documents")
    .createSignedUrl(filePath, 60 * 5);

  if (error || !data) return { error: "Bağlantı oluşturulamadı." };
  return { url: data.signedUrl };
}

export async function rejectApplicationAction(applicationId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Oturum bulunamadı." } as const;

  const { data, error } = await supabase
    .from("applications")
    .update({ status: "rejected" })
    .eq("id", applicationId)
    .eq("status", "pending")
    .select("job_id")
    .single();

  if (error || !data) {
    return { error: "Başvuru reddedilemedi." } as const;
  }

  revalidatePath(`/ilanlar/${data.job_id}`);
  return { ok: true } as const;
}
