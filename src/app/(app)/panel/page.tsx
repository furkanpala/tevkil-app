import Link from "next/link";
import { Star, ExternalLink } from "lucide-react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "./profile-form";
import { VerificationCard } from "./verification-card";
import { AvatarUpload } from "./avatar-upload";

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
    return (
      <main className="mx-auto max-w-md w-full p-10">
        <Card>
          <CardHeader>
            <CardTitle>Profil yüklenemedi</CardTitle>
            <CardDescription>
              Profil kaydınız bulunamadı. Lütfen destek ile iletişime geçin.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  const roleLabel = profile.role === "stajyer" ? "Stajyer Avukat" : "Avukat";
  const isReliable =
    Number(profile.rating) > 4.5 && profile.total_jobs_done > 10;

  return (
    <main className="mx-auto max-w-6xl w-full px-4 py-10 space-y-6">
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
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <CardTitle>Profil Bilgileri</CardTitle>
                <CardDescription>
                  Profil sayfanızı görüntülemek için{" "}
                  <Link
                    href={`/profil/${user.id}`}
                    className="underline inline-flex items-center gap-0.5"
                  >
                    profilim <ExternalLink className="h-3 w-3" />
                  </Link>
                  .
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <AvatarUpload
              userId={user.id}
              fullName={profile.full_name}
              avatarUrl={profile.avatar_url}
            />
            <ProfileForm
              profile={{
                full_name: profile.full_name,
                baro_city: profile.baro_city,
                sicil_no: profile.sicil_no,
                phone: profile.phone,
                iban: profile.iban,
                role: profile.role,
                bio: profile.bio,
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
  );
}
