import { redirect } from "next/navigation";
import { DashboardOverview } from "@/components/DashboardOverview";
import { getProfile, listActivityLogs, listOpportunities } from "@/lib/supabase/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserProfile } from "@/types/notice2action";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?setup=required");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [profileRow, opportunities, activityLogs] = await Promise.all([
    getProfile(supabase, user.id),
    listOpportunities(supabase, user.id),
    listActivityLogs(supabase, user.id),
  ]);

  const profile: UserProfile = profileRow ?? {
    id: user.id,
    email: user.email ?? null,
    fullName: (user.user_metadata?.full_name as string) || "Applicant",
    educationLevel: null,
    college: null,
    courseBranch: null,
    graduationYear: null,
    skills: [],
    cgpaOrPercentage: null,
    gradeScale: null,
    preferredOpportunities: [],
    location: null,
    onboardingCompleted: false,
  };

  return (
    <DashboardOverview
      mode="real"
      profile={profile}
      opportunities={opportunities}
      activityLogs={activityLogs}
    />
  );
}
