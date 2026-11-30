"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, FilePlus2 } from "lucide-react";
import {
  EligibilityBadge,
  OpportunityTypeBadge,
  TrackerStatusBadge,
} from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { TRACKER_STATUSES } from "@/lib/schemas/notice";
import { formatDateDisplay } from "@/lib/utils";
import type { OpportunityRecord, TrackerStatus } from "@/types/notice2action";

interface OpportunitiesListViewProps {
  mode: "real" | "demo";
  opportunities: OpportunityRecord[];
  onStatusChange: (
    opportunityId: string,
    status: TrackerStatus,
    submissionConfirmed?: boolean
  ) => Promise<void>;
}

export function OpportunitiesListView({
  mode,
  opportunities,
  onStatusChange,
}: OpportunitiesListViewProps) {
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [pendingSubmit, setPendingSubmit] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const prefix = mode === "demo" ? "/demo" : "/dashboard";

  const visible =
    filterStatus === "all"
      ? opportunities
      : opportunities.filter((o) => o.trackerStatus === filterStatus);

  async function handleSelectStatus(opp: OpportunityRecord, nextStatus: TrackerStatus) {
    if (nextStatus === "Submitted" && opp.trackerStatus !== "Submitted") {
      setPendingSubmit({ id: opp.id, title: opp.title });
      return;
    }
    setUpdatingId(opp.id);
    try {
      await onStatusChange(opp.id, nextStatus, false);
    } finally {
      setUpdatingId(null);
    }
  }

  async function confirmSubmission() {
    if (!pendingSubmit) return;
    setUpdatingId(pendingSubmit.id);
    try {
      await onStatusChange(pendingSubmit.id, "Submitted", true);
    } finally {
      setUpdatingId(null);
      setPendingSubmit(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
            Opportunity Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage application stages across every opportunity notice.
          </p>
        </div>

        <Link
          href={`${prefix}/analyze`}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <FilePlus2 className="h-4 w-4" />
          Analyze Notice
        </Link>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterStatus("all")}
          className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
            filterStatus === "all"
              ? "border-[#0B192C] bg-[#0B192C] text-white"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          All ({opportunities.length})
        </button>
        {TRACKER_STATUSES.map((st) => {
          const count = opportunities.filter((o) => o.trackerStatus === st).length;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`rounded-full border px-3 py-1 text-xs font-medium cursor-pointer ${
                filterStatus === st
                  ? "border-blue-600 bg-blue-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-slate-500">
            No opportunities found in this tracker stage.
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Opportunity</th>
                  <th className="px-4 py-3">Eligibility</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Checklist</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visible.map((opp) => {
                  const total = opp.tasks?.length ?? 0;
                  const done = opp.tasks?.filter((t) => t.status === "completed").length ?? 0;
                  return (
                    <tr key={opp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <Link
                            href={`${prefix}/opportunities/${opp.id}`}
                            className="font-semibold text-[#0B192C] hover:text-blue-600"
                          >
                            {opp.title}
                          </Link>
                          <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                            <span>{opp.organization}</span>
                            <OpportunityTypeBadge type={opp.opportunityType} />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <EligibilityBadge status={opp.latestEligibility?.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5 text-slate-400" />
                          {formatDateDisplay(opp.deadline)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-slate-700">
                        {done}/{total} done
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <TrackerStatusBadge status={opp.trackerStatus} />
                          <select
                            aria-label={`Change status for ${opp.title}`}
                            disabled={updatingId === opp.id}
                            value={opp.trackerStatus}
                            onChange={(e) =>
                              handleSelectStatus(opp, e.target.value as TrackerStatus)
                            }
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                          >
                            {TRACKER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`${prefix}/opportunities/${opp.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Details
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(pendingSubmit)}
        title="Confirm Manual Application Submission"
        description={`Confirm that you personally submitted "${pendingSubmit?.title}" on the official portal. NOTICE2ACTION never submits applications automatically.`}
        confirmLabel="Yes, Mark as Submitted"
        loading={Boolean(updatingId)}
        onConfirm={confirmSubmission}
        onCancel={() => setPendingSubmit(null)}
      />
    </div>
  );
}
