import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoginForm } from "./login-form";

export const metadata = { title: "Giriş Yap | Avukat Tevkil" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Giriş Yap</CardTitle>
        <CardDescription>
          Hesabınıza erişmek için e-posta ve şifrenizi girin.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <LoginForm next={next} />
        <p className="text-sm text-muted-foreground text-center">
          Hesabınız yok mu?{" "}
          <Link href="/kayit" className="font-medium underline-offset-4 hover:underline">
            Kayıt Ol
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
