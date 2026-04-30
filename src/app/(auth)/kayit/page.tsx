import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RegisterForm } from "./register-form";

export const metadata = { title: "Kayıt Ol | Avukat Tevkil" };

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Kayıt Ol</CardTitle>
        <CardDescription>
          Avukat Tevkil platformuna katılmak için bilgilerinizi girin.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RegisterForm />
        <p className="text-sm text-muted-foreground text-center">
          Zaten üye misiniz?{" "}
          <Link
            href="/giris"
            className="font-medium underline-offset-4 hover:underline"
          >
            Giriş Yap
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
