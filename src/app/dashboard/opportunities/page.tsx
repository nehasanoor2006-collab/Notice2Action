"use client";

import { useEffect, useState } from "react";
import { OpportunitiesListView } from "@/components/OpportunitiesListView";
import type { OpportunityRecord, TrackerStatus } from "@/types/notice2action";

export default function DashboardOpportunitiesPage() {
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadOpportunities() {
    try {
      const res = await fetch("/api/opportunities");
      const data = (await res.json()) as {
        opportunities?: OpportunityRecord[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Failed to load opportunities");
      setOpportunities(data.opportunities || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load opportunities");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadOpportunities();
  }, []);

  async function handleStatusChange(
    opportunityId: string,
    status: TrackerStatus,
    submissionConfirmed?: boolean
  ) {
    const res = await fetch(`/api/opportunities/${opportunityId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackerStatus: status, submissionConfirmed }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(data?.error || "Status update failed");
    }
    setOpportunities((prev) =>
      prev.map((opp) =>
        opp.id === opportunityId ? { ...opp, trackerStatus: status } : opp
      )
    );
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Loading tracked opportunities...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  return (
    <OpportunitiesListView
      mode="real"
      opportunities={opportunities}
      onStatusChange={handleStatusChange}
    />
  );
}
