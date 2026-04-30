import Link from "next/link";
import { Scale, LayoutDashboard, ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "../(auth)/actions";
import { CourthouseToggle } from "./courthouse-toggle";

export function AppHeader({
  isOnlineAtCourthouse,
  currentCourthouse,
}: {
  isOnlineAtCourthouse: boolean;
  currentCourthouse: string | null;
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

        <CourthouseToggle
          isOnline={isOnlineAtCourthouse}
          city={currentCourthouse}
        />

        <form action={signOutAction}>
          <Button type="submit" variant="ghost" size="sm">
            Çıkış
          </Button>
        </form>
      </div>
    </header>
  );
}
