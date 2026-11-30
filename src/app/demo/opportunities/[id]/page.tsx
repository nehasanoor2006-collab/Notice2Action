"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { OpportunityDetailView } from "@/components/OpportunityDetailView";
import { useDemoWorkspace } from "@/components/demo/DemoContext";

export default function DemoOpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    profile,
    opportunities,
    activityLogs,
    updateStatus,
    toggleTask,
    addTask,
    deleteOpportunity,
    recordVersionComparison,
  } = useDemoWorkspace();

  const opportunity = opportunities.find((o) => o.id === params.id);

  if (!opportunity) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-sm font-semibold text-[#0B192C]">Demo opportunity not found</p>
        <Link
          href="/demo/opportunities"
          className="mt-3 inline-block text-xs font-semibold text-blue-600 hover:underline"
        >
          Back to Demo Opportunities →
        </Link>
      </div>
    );
  }

  const oppLogs = activityLogs.filter((l) => l.opportunityId === opportunity.id);

  return (
    <OpportunityDetailView
      mode="demo"
      opportunity={opportunity}
      profile={profile}
      logs={oppLogs}
      onStatusChange={(status, confirmed) =>
        updateStatus(opportunity.id, status, confirmed)
      }
      onToggleTask={(task) => toggleTask(opportunity.id, task)}
      onAddTask={(payload) => addTask(opportunity.id, payload)}
      onDeleteOpportunity={async () => {
        await deleteOpportunity(opportunity.id);
        router.push("/demo/opportunities");
      }}
      onVersionCompared={(payload) =>
        recordVersionComparison(opportunity.id, payload)
      }
    />
  );
}
