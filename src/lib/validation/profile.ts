import { z } from "zod";
import { BARO_CITY_SET } from "@/lib/data/baros";
import { signUpSchema } from "./auth";

// Profile edit reuses the same validators as signup, minus auth fields.
// Keeping a separate schema decouples the two — auth-only fields like
// email/password don't leak in here.
export const profileUpdateSchema = z.object({
  full_name: z.string().min(3, "Ad Soyad en az 3 karakter olmalıdır"),
  baro_city: z
    .string()
    .min(1, "Baro şehri seçiniz")
    .refine((v) => BARO_CITY_SET.has(v), "Geçerli bir baro seçiniz"),
  sicil_no: z
    .string()
    .min(2, "Sicil numarası zorunludur")
    .max(20, "Sicil numarası çok uzun"),
  phone: signUpSchema.shape.phone,
  iban: signUpSchema.shape.iban,
  bio: z
    .string()
    .max(1000, "Tanıtım yazısı en fazla 1000 karakter olabilir")
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
