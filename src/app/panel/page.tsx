import Link from "next/link";
import { Scale, Star } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { signOutAction } from "../(auth)/actions";
import { ProfileForm } from "./profile-form";
import { VerificationCard } from "./verification-card";

export const metadata = { title: "Panel | Avukat Tevkil" };

export default async function PanelPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data: profile, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    // Trigger should have created the row; if it didn't, we surface this
    // rather than silently breaking the page.
    return (
      <div className="min-h-svh flex items-center justify-center p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Profil yüklenemedi</CardTitle>
            <CardDescription>
              Profil kaydınız bulunamadı. Lütfen destek ile iletişime geçin.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const roleLabel = profile.role === "stajyer" ? "Stajyer Avukat" : "Avukat";
  const isReliable =
    Number(profile.rating) > 4.5 && profile.total_jobs_done > 10;

  return (
    <div className="min-h-svh flex flex-col">
      <header className="border-b">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Scale className="h-5 w-5" />
            <span>Avukat Tevkil</span>
          </Link>
          <form action={signOutAction}>
            <Button type="submit" variant="ghost" size="sm">
              Çıkış Yap
            </Button>
          </form>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-10 space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold tracking-tight">
            Hoş geldiniz, {profile.full_name || user.email}
          </h1>
          <Badge variant="secondary">{roleLabel}</Badge>
          {isReliable ? (
            <Badge variant="success" className="gap-1">
              <Star className="h-3.5 w-3.5" />
              Güvenilir Tevkil
            </Badge>
          ) : null}
        </div>

        <VerificationCard
          userId={user.id}
          status={profile.verification_status}
          rejectionReason={profile.verification_rejection_reason}
          hasDocument={!!profile.verification_document_url}
          role={profile.role}
        />

        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Profil Bilgileri</CardTitle>
              <CardDescription>
                Ödeme, iletişim ve baro bilgileriniz. IBAN değişikliği bir sonraki ödemenizden itibaren geçerli olur.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ProfileForm
                profile={{
                  full_name: profile.full_name,
                  baro_city: profile.baro_city,
                  sicil_no: profile.sicil_no,
                  phone: profile.phone,
                  iban: profile.iban,
                  role: profile.role,
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>İstatistikler</CardTitle>
              <CardDescription>
                Tamamlanan iş ve değerlendirme özetiniz.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Puan</span>
                <span className="font-semibold flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {Number(profile.rating).toFixed(2)} / 5
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Tamamlanan İş</span>
                <span className="font-semibold">{profile.total_jobs_done}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">E-posta</span>
                <span className="font-medium truncate">{user.email}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
