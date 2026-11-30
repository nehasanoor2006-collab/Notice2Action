"use client";

import { OpportunitiesListView } from "@/components/OpportunitiesListView";
import { useDemoWorkspace } from "@/components/demo/DemoContext";

export default function DemoOpportunitiesPage() {
  const { opportunities, updateStatus } = useDemoWorkspace();
  return (
    <OpportunitiesListView
      mode="demo"
      opportunities={opportunities}
      onStatusChange={updateStatus}
    />
  );
}
