import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AppHeader } from "./header";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/giris");

  const { data: profile } = await supabase
    .from("users")
    .select("is_online_at_courthouse, current_courthouse")
    .eq("id", user.id)
    .single();

  return (
    <div className="min-h-svh flex flex-col">
      <AppHeader
        isOnlineAtCourthouse={profile?.is_online_at_courthouse ?? false}
        currentCourthouse={profile?.current_courthouse ?? null}
      />
      <div className="flex-1">{children}</div>
    </div>
  );
}
