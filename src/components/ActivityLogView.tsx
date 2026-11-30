"use client";

import Link from "next/link";
import { Activity, CheckCircle2, OctagonX, ShieldCheck, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import type { AgentActivityLogRecord } from "@/types/notice2action";

interface ActivityLogViewProps {
  mode: "real" | "demo";
  logs: AgentActivityLogRecord[];
}

export function ActivityLogView({ mode, logs }: ActivityLogViewProps) {
  const prefix = mode === "demo" ? "/demo" : "/dashboard";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
          Agent Activity & Audit Log
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete timestamped record of notice extractions, eligibility checks, manual re-checks,
          aborted workflows, and user safety confirmations.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-blue-600" />
            Audit Timeline ({logs.length} events)
          </CardTitle>
          <CardDescription>
            Every autonomous step and manual approval is logged for full transparency.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {logs.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No activity logged yet. Analyze a notice to start recording workflow events.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {logs.map((log) => {
                const badgeVariant =
                  log.status === "completed"
                    ? "emerald"
                    : log.status === "confirmed"
                    ? "blue"
                    : log.status === "aborted" || log.status === "paused"
                    ? "amber"
                    : log.status === "failed"
                    ? "rose"
                    : "neutral";

                return (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-start justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {log.status === "failed" ? (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        ) : log.status === "aborted" ? (
                          <OctagonX className="h-4 w-4 text-amber-600" />
                        ) : log.status === "confirmed" ? (
                          <ShieldCheck className="h-4 w-4 text-blue-600" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-[#0B192C]">{log.message}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{new Date(log.createdAt).toLocaleString()}</span>
                          <span>·</span>
                          <span className="font-mono">{log.actionType}</span>
                          {log.opportunityId && (
                            <>
                              <span>·</span>
                              <Link
                                href={`${prefix}/opportunities/${log.opportunityId}`}
                                className="font-semibold text-blue-600 hover:underline"
                              >
                                View Opportunity →
                              </Link>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <Badge variant={badgeVariant}>{log.status}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
