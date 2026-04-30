import { z } from "zod";
import { BARO_CITY_SET } from "@/lib/data/baros";

export const ROLES = ["avukat", "stajyer"] as const;
export type Role = (typeof ROLES)[number];

const TR_IBAN_LENGTH = 26;

function normalizeIban(value: string) {
  return value.replace(/\s+/g, "").toUpperCase();
}

function isValidTrIban(value: string) {
  const iban = normalizeIban(value);
  if (iban.length !== TR_IBAN_LENGTH) return false;
  if (!iban.startsWith("TR")) return false;
  if (!/^TR\d{24}$/.test(iban)) return false;

  // mod-97 check (ISO 13616)
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const numeric = rearranged
    .split("")
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 48 && code <= 57) return ch;
      return (code - 55).toString();
    })
    .join("");

  let remainder = 0;
  for (const digit of numeric) {
    remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder === 1;
}

const ibanSchema = z
  .string()
  .min(1, "IBAN zorunludur")
  .transform(normalizeIban)
  .refine(isValidTrIban, "Geçerli bir Türkiye IBAN'ı giriniz (TR ile başlayan 26 karakter)");

const phoneSchema = z
  .string()
  .min(1, "Telefon numarası zorunludur")
  .regex(/^(\+90|0)?5\d{9}$/, "Geçerli bir Türkiye cep telefonu giriniz");

export const signInSchema = z.object({
  email: z.email("Geçerli bir e-posta giriniz"),
  password: z.string().min(6, "Şifre en az 6 karakter olmalıdır"),
});

export const signUpSchema = z.object({
  role: z.enum(ROLES, { message: "Rol seçiniz" }),
  full_name: z.string().min(3, "Ad Soyad en az 3 karakter olmalıdır"),
  email: z.email("Geçerli bir e-posta giriniz"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalıdır"),
  baro_city: z
    .string()
    .min(1, "Baro şehri seçiniz")
    .refine((v) => BARO_CITY_SET.has(v), "Geçerli bir baro seçiniz"),
  sicil_no: z
    .string()
    .min(2, "Sicil numarası zorunludur")
    .max(20, "Sicil numarası çok uzun"),
  phone: phoneSchema,
  iban: ibanSchema,
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
