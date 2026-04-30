import Link from "next/link";
import { Scale } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh flex flex-col">
      <header className="border-b">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <Scale className="h-5 w-5" />
            <span>Avukat Tevkil</span>
          </Link>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
