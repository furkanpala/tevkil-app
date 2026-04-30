import { z } from "zod";
import { BARO_CITY_SET } from "@/lib/data/baros";
import { JOB_TYPES } from "@/lib/data/job-types";

export const createJobSchema = z.object({
  title: z
    .string()
    .min(3, "Başlık en az 3 karakter olmalıdır")
    .max(120, "Başlık en fazla 120 karakter olmalıdır"),
  description: z
    .string()
    .min(10, "Açıklama en az 10 karakter olmalıdır")
    .max(4000, "Açıklama en fazla 4000 karakter olmalıdır"),
  courthouse: z
    .string()
    .min(1, "Adliye şehri seçiniz")
    .refine((v) => BARO_CITY_SET.has(v), "Geçerli bir şehir seçiniz"),
  location: z
    .string()
    .min(3, "Konum en az 3 karakter olmalıdır")
    .max(200, "Konum en fazla 200 karakter olmalıdır"),
  job_type: z.enum(JOB_TYPES, { message: "İş türü seçiniz" }),
  scheduled_at: z
    .string()
    .min(1, "Tarih ve saat seçiniz")
    .refine(
      (v) => !Number.isNaN(Date.parse(v)),
      "Geçerli bir tarih giriniz",
    )
    .refine(
      (v) => Date.parse(v) > Date.now(),
      "Tarih geçmişte olamaz",
    ),
  is_urgent: z.boolean(),
  agreed_price: z
    .number({ message: "Geçerli bir tutar giriniz" })
    .positive("Tutar 0'dan büyük olmalıdır")
    .max(1_000_000, "Tutar çok yüksek"),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;

export const applyToJobSchema = z.object({
  job_id: z.uuid("Geçersiz ilan"),
  message: z
    .string()
    .max(1000, "Mesaj en fazla 1000 karakter olmalıdır")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  // Counter-offer (pazarlık). Empty string → use the listed price (null).
  proposed_price: z
    .string()
    .optional()
    .transform((v) => (v && v.trim() !== "" ? Number(v) : null))
    .pipe(
      z
        .number({ message: "Tutar geçerli bir sayı olmalıdır" })
        .positive("Tutar 0'dan büyük olmalıdır")
        .max(1_000_000, "Tutar çok yüksek")
        .nullable(),
    ),
});

export type ApplyToJobInput = z.infer<typeof applyToJobSchema>;
