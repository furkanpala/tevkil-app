import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft, Star, CheckCircle2, Award } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Profil | Avukat Tevkil" };

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data: profile } = await supabase
    .from("users")
    .select(
      "id, full_name, role, baro_city, sicil_no, rating, total_jobs_done, bio, avatar_url, verification_status, created_at",
    )
    .eq("id", id)
    .maybeSingle();

  if (!profile) notFound();

  const roleLabel = profile.role === "stajyer" ? "Stajyer Avukat" : "Avukat";
  const isReliable =
    Number(profile.rating) > 4.5 && profile.total_jobs_done > 10;
  const isOwnProfile = profile.id === user.id;

  return (
    <main className="mx-auto max-w-3xl w-full px-4 py-10 space-y-6">
      <Link
        href="/ilanlar"
        className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
      >
        <ArrowLeft className="h-4 w-4" /> Geri
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start gap-4">
            <Avatar
              src={profile.avatar_url}
              name={profile.full_name}
              size="xl"
            />
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-2xl">
                  {profile.full_name || "İsimsiz Kullanıcı"}
                </CardTitle>
                {profile.verification_status === "verified" ? (
                  <Badge variant="success" className="gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Doğrulanmış
                  </Badge>
                ) : null}
                {isReliable ? (
                  <Badge variant="success" className="gap-1">
                    <Award className="h-3.5 w-3.5" /> Güvenilir Tevkil
                  </Badge>
                ) : null}
              </div>
              <CardDescription className="space-x-2">
                <span>{roleLabel}</span>
                <span>·</span>
                <span>{profile.baro_city}</span>
                <span>·</span>
                <span>Sicil: {profile.sicil_no}</span>
              </CardDescription>

              <div className="flex items-center gap-4 text-sm pt-1">
                <span className="flex items-center gap-1">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="font-semibold">
                    {Number(profile.rating).toFixed(2)}
                  </span>
                  <span className="text-muted-foreground">/ 5</span>
                </span>
                <span className="text-muted-foreground">·</span>
                <span>
                  <span className="font-semibold">
                    {profile.total_jobs_done}
                  </span>{" "}
                  <span className="text-muted-foreground">tamamlanan iş</span>
                </span>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold mb-1">Hakkında</h3>
            {profile.bio ? (
              <p className="text-sm whitespace-pre-wrap">{profile.bio}</p>
            ) : (
              <p className="text-sm text-muted-foreground italic">
                {isOwnProfile
                  ? "Henüz bir tanıtım yazısı eklemediniz. Panelden ekleyebilirsiniz."
                  : "Henüz bir tanıtım yazısı yok."}
              </p>
            )}
          </div>

          {isOwnProfile ? (
            <div className="text-sm">
              <Link href="/panel" className="underline hover:no-underline">
                Profilinizi düzenleyin →
              </Link>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
