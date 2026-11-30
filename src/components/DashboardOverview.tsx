"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FilePlus2,
  FolderKanban,
  Search,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  EligibilityBadge,
  OpportunityTypeBadge,
  TrackerStatusBadge,
} from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatDateDisplay, formatRelativeTime, getDaysRemaining } from "@/lib/utils";
import type {
  AgentActivityLogRecord,
  OpportunityRecord,
  UserProfile,
} from "@/types/notice2action";

interface DashboardOverviewProps {
  mode: "real" | "demo";
  profile: UserProfile;
  opportunities: OpportunityRecord[];
  activityLogs: AgentActivityLogRecord[];
}

export function DashboardOverview({
  mode,
  profile,
  opportunities,
  activityLogs,
}: DashboardOverviewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const prefix = mode === "demo" ? "/demo" : "/dashboard";

  const metrics = useMemo(() => {
    const total = opportunities.length;
    const eligible = opportunities.filter(
      (o) => o.latestEligibility?.status === "eligible"
    ).length;
    const inProgress = opportunities.filter((o) =>
      ["Reviewing", "Preparing", "Ready to Apply"].includes(o.trackerStatus)
    ).length;
    const upcomingDeadlines = opportunities.filter((o) => {
      const days = getDaysRemaining(o.deadline);
      return days !== null && days >= 0 && days <= 14;
    }).length;
    return { total, eligible, inProgress, upcomingDeadlines };
  }, [opportunities]);

  const filteredOpportunities = useMemo(() => {
    return opportunities.filter((opp) => {
      const matchesQuery =
        !searchQuery.trim() ||
        opp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        opp.organization.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus =
        statusFilter === "all" || opp.trackerStatus === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [opportunities, searchQuery, statusFilter]);

  return (
    <div className="space-y-7">
      {/* Welcome & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0B192C]">
            Welcome back{profile.fullName ? `, ${profile.fullName.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track opportunity notices, verify eligibility with evidence, and stay ahead of
            deadlines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`${prefix}/profile`}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-[#0B192C] shadow-2xs hover:bg-slate-50 transition-colors"
          >
            <UserCheck className="h-4 w-4 text-slate-500" />
            Edit Profile
          </Link>
          <Link
            href={`${prefix}/analyze`}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 transition-colors"
          >
            <FilePlus2 className="h-4 w-4" />
            Analyze New Notice
          </Link>
        </div>
      </div>

      {!profile.onboardingCompleted && mode === "real" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-4">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm font-semibold text-[#0B192C]">
                Complete your applicant profile for accurate eligibility matching
              </p>
              <p className="text-xs text-slate-600">
                Add your education level, graduation year, skills, and location so the agent never
                guesses.
              </p>
            </div>
          </div>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132945]"
          >
            Complete Profile
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Total Opportunities",
            value: metrics.total,
            sub: "Saved & analyzed notices",
            icon: FolderKanban,
            accent: "text-blue-600 bg-blue-50",
          },
          {
            label: "Eligible Opportunities",
            value: metrics.eligible,
            sub: "Verified against profile",
            icon: CheckCircle2,
            accent: "text-emerald-600 bg-emerald-50",
          },
          {
            label: "In Progress",
            value: metrics.inProgress,
            sub: "Reviewing, Preparing & Ready",
            icon: Clock,
            accent: "text-amber-600 bg-amber-50",
          },
          {
            label: "Upcoming Deadlines",
            value: metrics.upcomingDeadlines,
            sub: "Due within next 14 days",
            icon: CalendarClock,
            accent: "text-rose-600 bg-rose-50",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">{kpi.label}</span>
                  <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.accent}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B192C]">
                  {kpi.value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Content Split: Opportunities + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#0B192C]">
              Opportunity Workflows
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notices..."
                  className="h-8 rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs text-[#0B192C] focus:border-blue-500 focus:outline-none"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="Saved">Saved</option>
                <option value="Reviewing">Reviewing</option>
                <option value="Preparing">Preparing</option>
                <option value="Ready to Apply">Ready to Apply</option>
                <option value="Submitted">Submitted</option>
                <option value="Accepted">Accepted</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
          </div>

          {filteredOpportunities.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FolderKanban className="h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-[#0B192C]">
                  {opportunities.length === 0
                    ? "No opportunity notices analyzed yet"
                    : "No opportunities match your filter"}
                </p>
                <p className="mt-1 max-w-sm text-xs text-slate-500">
                  Upload a scholarship, internship, or fellowship notice PDF to generate an
                  evidence-backed action plan.
                </p>
                <Link
                  href={`${prefix}/analyze`}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Analyze Your First Notice
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredOpportunities.map((opp) => {
                const daysLeft = getDaysRemaining(opp.deadline);
                const totalTasks = opp.tasks?.length ?? 0;
                const doneTasks =
                  opp.tasks?.filter((t) => t.status === "completed").length ?? 0;
                const pct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

                return (
                  <Card
                    key={opp.id}
                    className="transition-all hover:border-slate-300 hover:shadow-sm"
                  >
                    <CardContent className="p-5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <OpportunityTypeBadge type={opp.opportunityType} />
                            <EligibilityBadge status={opp.latestEligibility?.status} />
                            <TrackerStatusBadge status={opp.trackerStatus} />
                            {opp.versions?.[0]?.analysisProvider === "demo_simulation" && (
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800 ring-1 ring-amber-200">
                                Demo Simulation
                              </span>
                            )}
                          </div>
                          <Link
                            href={`${prefix}/opportunities/${opp.id}`}
                            className="mt-2.5 block font-display text-base font-semibold text-[#0B192C] hover:text-blue-600 transition-colors"
                          >
                            {opp.title}
                          </Link>
                          <p className="text-xs text-slate-500">{opp.organization}</p>
                        </div>

                        <div className="text-right">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                              daysLeft === null
                                ? "bg-slate-100 text-slate-600"
                                : daysLeft < 0
                                ? "bg-rose-50 text-rose-700"
                                : daysLeft <= 7
                                ? "bg-amber-50 text-amber-800"
                                : "bg-blue-50 text-blue-700"
                            }`}
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            {opp.deadline
                              ? daysLeft !== null && daysLeft >= 0
                                ? `${daysLeft}d left (${formatDateDisplay(opp.deadline)})`
                                : `Past (${formatDateDisplay(opp.deadline)})`
                              : "Deadline not stated"}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3">
                        <div className="flex flex-1 items-center gap-3 min-w-[180px]">
                          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-blue-600 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-600">
                            {doneTasks}/{totalTasks} tasks
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs">
                          <span className="text-slate-400">v{opp.latestVersionNumber}</span>
                          <Link
                            href={`${prefix}/opportunities/${opp.id}`}
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
                          >
                            Open Workflow
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Agent Activity */}
        <div className="lg:col-span-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-blue-600" />
                  Recent Agent Activity
                </CardTitle>
                <CardDescription>Auditable workflow actions</CardDescription>
              </div>
              <Link
                href={`${prefix}/activity`}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {activityLogs.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No agent events recorded yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {activityLogs.slice(0, 7).map((log) => (
                    <div
                      key={log.id}
                      className="relative border-l-2 border-slate-200 pl-3.5 pb-1"
                    >
                      <span
                        className={`absolute top-1 -left-[5px] h-2 w-2 rounded-full ${
                          log.status === "failed"
                            ? "bg-rose-500"
                            : log.status === "aborted"
                            ? "bg-amber-500"
                            : log.status === "confirmed"
                            ? "bg-emerald-500"
                            : "bg-blue-600"
                        }`}
                      />
                      <p className="text-xs font-medium leading-snug text-[#0B192C]">
                        {log.message}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatRelativeTime(log.createdAt)} · {log.actionType.replace(/_/g, " ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
