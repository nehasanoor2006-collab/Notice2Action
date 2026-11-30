"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { OpportunityDetailView } from "@/components/OpportunityDetailView";
import type {
  AgentActivityLogRecord,
  ApplicationTaskRecord,
  OpportunityRecord,
  TrackerStatus,
} from "@/types/notice2action";

export default function DashboardOpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const [opportunity, setOpportunity] = useState<OpportunityRecord | null>(null);
  const [logs, setLogs] = useState<AgentActivityLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDetail = useCallback(async () => {
    try {
      const [oppRes, logRes] = await Promise.all([
        fetch(`/api/opportunities/${id}`),
        fetch(`/api/activity?opportunityId=${encodeURIComponent(id)}`),
      ]);
      const oppJson = (await oppRes.json()) as {
        opportunity?: OpportunityRecord;
        error?: string;
      };
      if (!oppRes.ok || !oppJson.opportunity) {
        throw new Error(oppJson.error || "Opportunity not found");
      }
      const logJson = (await logRes.json().catch(() => ({ logs: [] }))) as {
        logs?: AgentActivityLogRecord[];
      };
      setOpportunity(oppJson.opportunity);
      setLogs(logJson.logs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load opportunity");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchDetail();
  }, [fetchDetail]);

  async function handleStatusChange(status: TrackerStatus, submissionConfirmed?: boolean) {
    const res = await fetch(`/api/opportunities/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ trackerStatus: status, submissionConfirmed }),
    });
    if (!res.ok) {
      const errData = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(errData?.error || "Failed to update status");
    }
    await fetchDetail();
  }

  async function handleToggleTask(task: ApplicationTaskRecord) {
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    const res = await fetch("/api/tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: task.id, status: nextStatus }),
    });
    if (!res.ok) throw new Error("Failed to update task");
    const data = (await res.json()) as { task: ApplicationTaskRecord };
    setOpportunity((prev) =>
      prev
        ? {
            ...prev,
            tasks: (prev.tasks || []).map((t) => (t.id === task.id ? data.task : t)),
          }
        : prev
    );
  }

  async function handleAddTask(payload: {
    title: string;
    category: ApplicationTaskRecord["category"];
    priority: ApplicationTaskRecord["priority"];
    dueDate: string | null;
  }) {
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opportunityId: id, ...payload }),
    });
    if (!res.ok) throw new Error("Failed to create task");
    const data = (await res.json()) as { task: ApplicationTaskRecord };
    setOpportunity((prev) =>
      prev ? { ...prev, tasks: [...(prev.tasks || []), data.task] } : prev
    );
  }

  async function handleDelete() {
    const res = await fetch(`/api/opportunities/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard/opportunities");
      router.refresh();
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
        Loading opportunity workflow...
      </div>
    );
  }

  if (error || !opportunity) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
        {error || "Opportunity not found."}
      </div>
    );
  }

  return (
    <OpportunityDetailView
      mode="real"
      opportunity={opportunity}
      logs={logs}
      onStatusChange={handleStatusChange}
      onToggleTask={handleToggleTask}
      onAddTask={handleAddTask}
      onDeleteOpportunity={handleDelete}
      onVersionCompared={() => void fetchDetail()}
    />
  );
}
