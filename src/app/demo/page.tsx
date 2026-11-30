"use client";

import { DashboardOverview } from "@/components/DashboardOverview";
import { useDemoWorkspace } from "@/components/demo/DemoContext";

export default function DemoDashboardPage() {
  const { profile, opportunities, activityLogs } = useDemoWorkspace();
  return (
    <DashboardOverview
      mode="demo"
      profile={profile}
      opportunities={opportunities}
      activityLogs={activityLogs}
    />
  );
}
