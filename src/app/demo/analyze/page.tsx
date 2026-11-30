"use client";

import { NoticeAnalyzerView } from "@/components/NoticeAnalyzerView";
import { useDemoWorkspace } from "@/components/demo/DemoContext";

export default function DemoAnalyzePage() {
  const { profile, addOpportunity } = useDemoWorkspace();
  return (
    <NoticeAnalyzerView
      mode="demo"
      profile={profile}
      onOpportunityCreated={addOpportunity}
    />
  );
}
