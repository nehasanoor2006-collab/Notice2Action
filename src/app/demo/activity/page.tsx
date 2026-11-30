"use client";

import { ActivityLogView } from "@/components/ActivityLogView";
import { useDemoWorkspace } from "@/components/demo/DemoContext";

export default function DemoActivityPage() {
  const { activityLogs } = useDemoWorkspace();
  return <ActivityLogView mode="demo" logs={activityLogs} />;
}
