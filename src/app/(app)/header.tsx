import Link from "next/link";
import { Scale, LayoutDashboard, ListPlus, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { signOutAction } from "../(auth)/actions";

export function AppHeader({
  userId,
  fullName,
  avatarUrl,
}: {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
}) {
  return (
    <header className="border-b sticky top-0 bg-background/95 backdrop-blur z-30">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center gap-3">
        <Link href="/" className="flex items-center gap-2 font-semibold mr-2">
          <Scale className="h-5 w-5" />
          <span className="hidden sm:inline">Avukat Tevkil</span>
        </Link>

        <nav className="flex items-center gap-1">
          <Button asChild variant="ghost" size="sm">
            <Link href="/ilanlar">
              <ListPlus className="h-4 w-4" />
              <span className="hidden sm:inline">İlanlar</span>
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/panel">
              <LayoutDashboard className="h-4 w-4" />
              <span className="hidden sm:inline">Panel</span>
            </Link>
          </Button>
        </nav>

        <div className="flex-1" />

        <Link
          href={`/profil/${userId}`}
          className="flex items-center gap-2 rounded-full px-2 py-1 hover:bg-accent transition-colors"
          aria-label="Profilim"
        >
          <Avatar src={avatarUrl} name={fullName} size="sm" />
          <span className="hidden sm:inline text-sm font-medium max-w-[160px] truncate">
            {fullName || "Profilim"}
          </span>
          <User className="h-4 w-4 sm:hidden" />
        </Link>

        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="sm">
            Çıkış
          </Button>
        </form>
      </div>
    </header>
  );
}
