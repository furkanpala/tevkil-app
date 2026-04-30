import Link from "next/link";
import { Scale, Gavel, ShieldCheck, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-svh flex flex-col">
      <header className="border-b">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Scale className="h-5 w-5" />
            <span>Avukat Tevkil</span>
          </Link>
          <nav className="flex items-center gap-2">
            {user ? (
              <Button asChild size="sm">
                <Link href="/panel">Panele Git</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/giris">Giriş Yap</Link>
                </Button>
                <Button asChild size="sm">
                  <Link href="/kayit">Kayıt Ol</Link>
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-20 text-center">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Türkiye&apos;nin avukat tevkil platformu
          </h1>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Acil duruşma, ifade ve kalem işleri için güvenilir meslektaş bulun.
            Ödeme havuzda güvende, iş tamamlanınca tek tıkla aktarılır.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/kayit">Hemen Başla</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/giris">Giriş Yap</Link>
            </Button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 grid gap-6 md:grid-cols-3">
          <Feature
            icon={<Gavel className="h-5 w-5" />}
            title="Hızlı İlan"
            text="Duruşma, ifade veya kalem işinizi dakikalar içinde ilan edin."
          />
          <Feature
            icon={<ShieldCheck className="h-5 w-5" />}
            title="Güvenli Ödeme"
            text="Ödeme havuzda tutulur, iş tamamlanınca otomatik aktarılır."
          />
          <Feature
            icon={<MapPin className="h-5 w-5" />}
            title="Adliyede Misin?"
            text="Bulunduğunuz adliyedeki acil tevkil ilanlarını anında görün."
          />
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Avukat Tevkil
        </div>
      </footer>
    </div>
  );
}

function Feature({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-xl border p-6">
      <div className="h-10 w-10 rounded-md bg-secondary text-secondary-foreground flex items-center justify-center">
        {icon}
      </div>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
