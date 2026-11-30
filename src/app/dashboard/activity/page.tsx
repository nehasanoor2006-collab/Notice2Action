import { redirect } from "next/navigation";
import { ActivityLogView } from "@/components/ActivityLogView";
import { listActivityLogs } from "@/lib/supabase/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function DashboardActivityPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?setup=required");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const logs = await listActivityLogs(supabase, user.id);
  return <ActivityLogView mode="real" logs={logs} />;
}
