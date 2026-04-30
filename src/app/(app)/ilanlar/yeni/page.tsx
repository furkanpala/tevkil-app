import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { JobForm } from "./job-form";

export const metadata = { title: "Yeni İlan | Avukat Tevkil" };

export default async function NewJobPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data: profile } = await supabase
    .from("users")
    .select("role, verification_status")
    .eq("id", user.id)
    .single();

  // Gate: only verified avukats can post. The DB trigger enforces this
  // too, but redirecting here gives a better UX than a 500.
  if (
    !profile ||
    profile.role !== "avukat" ||
    profile.verification_status !== "verified"
  ) {
    return (
      <main className="mx-auto max-w-md w-full p-10">
        <Card>
          <CardHeader>
            <CardTitle>İlan oluşturulamıyor</CardTitle>
            <CardDescription>
              {profile?.role === "stajyer"
                ? "Stajyer avukatlar ilan oluşturamaz, yalnızca kalem işlerine başvurabilir."
                : "İlan oluşturmak için hesabınızın doğrulanmış olması gerekir. Panelden belgenizi yükleyin."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <Link href="/panel">
                <ArrowLeft className="h-4 w-4" /> Panele Dön
              </Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl w-full px-4 py-10 space-y-6">
      <div>
        <Link
          href="/ilanlar"
          className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
        >
          <ArrowLeft className="h-4 w-4" /> İlanlara dön
        </Link>
        <h1 className="text-2xl font-bold tracking-tight mt-2">Yeni İlan</h1>
        <p className="text-sm text-muted-foreground">
          Tevkil ihtiyacınızın detaylarını girin. Açık ilanınız diğer avukatlara
          görüntülenecektir.
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <JobForm />
        </CardContent>
      </Card>
    </main>
  );
}
