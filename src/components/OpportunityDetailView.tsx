"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  FileText,
  FileUp,
  GitCompare,
  HelpCircle,
  ListChecks,
  Plus,
  Quote,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { COMPARISON_STAGES, LiveAgentPanel } from "@/components/LiveAgentPanel";
import {
  Badge,
  EligibilityBadge,
  OpportunityTypeBadge,
  TrackerStatusBadge,
} from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SAMPLE_REVISED_NOTICE_TEXT } from "@/lib/demo/sample-data";
import { TRACKER_STATUSES, type NoticeChangeDiff } from "@/lib/schemas/notice";
import { formatDateDisplay, getDaysRemaining } from "@/lib/utils";
import type {
  AgentActivityLogRecord,
  ApplicationTaskRecord,
  EligibilityRecord,
  LiveAgentEvent,
  NoticeVersionRecord,
  OpportunityRecord,
  TrackerStatus,
  UserProfile,
} from "@/types/notice2action";

interface OpportunityDetailViewProps {
  mode: "real" | "demo";
  opportunity: OpportunityRecord;
  profile?: UserProfile;
  logs: AgentActivityLogRecord[];
  onStatusChange: (status: TrackerStatus, submissionConfirmed?: boolean) => Promise<void>;
  onToggleTask: (task: ApplicationTaskRecord) => Promise<void>;
  onAddTask: (payload: {
    title: string;
    category: ApplicationTaskRecord["category"];
    priority: ApplicationTaskRecord["priority"];
    dueDate: string | null;
  }) => Promise<void>;
  onDeleteOpportunity?: () => Promise<void>;
  onVersionCompared?: (payload: {
    version: NoticeVersionRecord;
    diff: NoticeChangeDiff;
    eligibility: EligibilityRecord | null;
  }) => void;
}

type DetailTab = "overview" | "eligibility" | "action_plan" | "changes" | "audit";

export function OpportunityDetailView({
  mode,
  opportunity,
  profile,
  logs,
  onStatusChange,
  onToggleTask,
  onAddTask,
  onDeleteOpportunity,
  onVersionCompared,
}: OpportunityDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>("overview");
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmExternalOpen, setConfirmExternalOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Add task form
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskCategory, setNewTaskCategory] =
    useState<ApplicationTaskRecord["category"]>("step");
  const [newTaskPriority, setNewTaskPriority] =
    useState<ApplicationTaskRecord["priority"]>("medium");
  const [addingTask, setAddingTask] = useState(false);

  // Notice Change Detection state
  const [revInputTab, setRevInputTab] = useState<"pdf" | "text">("text");
  const [revFile, setRevFile] = useState<File | null>(null);
  const [revText, setRevText] = useState("");
  const [comparing, setComparing] = useState(false);
  const [compareEvents, setCompareEvents] = useState<LiveAgentEvent[]>([]);
  const [compareError, setCompareError] = useState<string | null>(null);
  const compareAbortRef = useRef<AbortController | null>(null);

  const prefix = mode === "demo" ? "/demo" : "/dashboard";
  const extraction = opportunity.extractedSummary;
  const eligibility = opportunity.latestEligibility;
  const tasks = opportunity.tasks || [];
  const versions = opportunity.versions || [];
  const latestDiff = versions.find((v) => v.diffFromPrevious)?.diffFromPrevious ?? null;
  const daysLeft = getDaysRemaining(opportunity.deadline);

  async function handleSelectStatus(next: TrackerStatus) {
    if (next === "Submitted" && opportunity.trackerStatus !== "Submitted") {
      setConfirmSubmitOpen(true);
      return;
    }
    setUpdatingStatus(true);
    try {
      await onStatusChange(next, false);
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleConfirmSubmission() {
    setUpdatingStatus(true);
    try {
      await onStatusChange("Submitted", true);
    } finally {
      setUpdatingStatus(false);
      setConfirmSubmitOpen(false);
    }
  }

  async function handleAddTaskSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newTaskTitle.trim().length < 2) return;
    setAddingTask(true);
    try {
      await onAddTask({
        title: newTaskTitle.trim(),
        category: newTaskCategory,
        priority: newTaskPriority,
        dueDate: opportunity.deadline,
      });
      setNewTaskTitle("");
    } finally {
      setAddingTask(false);
    }
  }

  async function handleRunComparison(e: React.FormEvent) {
    e.preventDefault();
    setCompareError(null);
    setCompareEvents([]);

    if (revInputTab === "pdf" && !revFile) {
      setCompareError("Upload a revised PDF notice or switch to Paste Text.");
      return;
    }
    if (revInputTab === "text" && revText.trim().length < 30) {
      setCompareError("Paste at least 30 characters of revised notice text.");
      return;
    }

    const latestVersion = versions[0];
    if (!latestVersion) {
      setCompareError("Baseline notice version not found.");
      return;
    }

    const formData = new FormData();
    formData.append("opportunityId", opportunity.id);
    if (revInputTab === "pdf" && revFile) {
      formData.append("file", revFile);
    } else {
      formData.append("noticeText", revText.trim());
    }

    if (mode === "demo") {
      formData.append("previousExtraction", JSON.stringify(latestVersion.extractedData));
      formData.append("previousRawText", latestVersion.rawText);
      formData.append("previousVersionNumber", String(latestVersion.versionNumber));
      if (profile) {
        formData.append("profileJson", JSON.stringify(profile));
      }
    }

    const controller = new AbortController();
    compareAbortRef.current = controller;
    setComparing(true);

    const endpoint = mode === "demo" ? "/api/demo/compare" : "/api/notices/compare";

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errJson = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errJson?.error || `Comparison failed (${response.status})`);
      }

      if (!response.body) throw new Error("Missing response stream.");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const line = frame.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const ev = JSON.parse(line.slice(6).trim()) as LiveAgentEvent;
          setCompareEvents((prev) => [...prev, ev]);

          if (ev.type === "error") {
            setCompareError(ev.message);
          } else if (ev.type === "complete" && ev.data && onVersionCompared) {
            const payload = ev.data as {
              version: NoticeVersionRecord;
              diff: NoticeChangeDiff;
              eligibility: EligibilityRecord | null;
            };
            onVersionCompared(payload);
            setRevFile(null);
            setRevText("");
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setCompareError(err instanceof Error ? err.message : "Comparison error");
      }
    } finally {
      setComparing(false);
      compareAbortRef.current = null;
    }
  }

  const completedTasks = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Header */}
      <div>
        <Link
          href={`${prefix}/opportunities`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#0B192C]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Opportunity Tracker
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <OpportunityTypeBadge type={opportunity.opportunityType} />
              <EligibilityBadge status={eligibility?.status} />
              <TrackerStatusBadge status={opportunity.trackerStatus} />
              <Badge variant="neutral">v{opportunity.latestVersionNumber}</Badge>
              {versions[0]?.analysisProvider === "demo_simulation" && (
                <Badge variant="amber">Demo Simulation</Badge>
              )}
            </div>

            <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#0B192C]">
              {opportunity.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{opportunity.organization}</p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <CalendarClock className="h-4 w-4 text-blue-600" />
                Deadline:{" "}
                {opportunity.deadline
                  ? `${formatDateDisplay(opportunity.deadline)}${
                      daysLeft !== null
                        ? daysLeft >= 0
                          ? ` (${daysLeft} days left)`
                          : " (Passed)"
                        : ""
                    }`
                  : opportunity.deadlineText || "Not specified in notice"}
              </span>

              {opportunity.officialUrl ? (
                <button
                  type="button"
                  onClick={() => setConfirmExternalOpen(true)}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  Official Application Portal
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Official URL not provided in notice
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Application Status
              </label>
              <select
                disabled={updatingStatus}
                value={opportunity.trackerStatus}
                onChange={(e) => handleSelectStatus(e.target.value as TrackerStatus)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#0B192C] focus:border-blue-500 focus:outline-none"
              >
                {TRACKER_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {onDeleteOpportunity && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-4 text-slate-400 hover:text-rose-600"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label="Delete opportunity"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {[
          { id: "overview" as const, label: "Overview & Evidence", icon: FileText },
          { id: "eligibility" as const, label: "Eligibility Breakdown", icon: ShieldCheck },
          {
            id: "action_plan" as const,
            label: `Action Plan (${completedTasks}/${tasks.length})`,
            icon: ListChecks,
          },
          {
            id: "changes" as const,
            label: `Change Detection (v${opportunity.latestVersionNumber})`,
            icon: GitCompare,
          },
          { id: "audit" as const, label: `Audit Log (${logs.length})`, icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#0B192C] text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-[#0B192C]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & EVIDENCE */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notice Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-slate-700">{extraction.summary}</p>
            </CardContent>
          </Card>

          {extraction.missingOrUncertainInfo.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                <HelpCircle className="h-4 w-4 text-amber-700" />
                Missing or Uncertain Information in Notice
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-amber-900">
                {extraction.missingOrUncertainInfo.map((item, idx) => (
                  <li key={idx}>
                    <strong>{item.field}:</strong> {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Eligibility Criteria with Evidence */}
            <Card>
              <CardHeader>
                <CardTitle>Extracted Eligibility Criteria</CardTitle>
                <CardDescription>Backed by verbatim snippets from the notice</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {extraction.eligibilityCriteria.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No explicit eligibility criteria extracted.
                  </p>
                ) : (
                  extraction.eligibilityCriteria.map((crit, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0B192C]">{crit.criterion}</p>
                        <Badge variant={crit.isMandatory ? "navy" : "neutral"}>
                          {crit.isMandatory ? "Mandatory" : "Preferred"}
                        </Badge>
                      </div>
                      <div className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-600">
                        <Quote className="mt-0.5 h-3 w-3 shrink-0 text-blue-500" />
                        <span className="italic">&ldquo;{crit.evidenceSnippet}&rdquo;</span>
                        {crit.pageReference && (
                          <span className="ml-auto shrink-0 font-mono text-[10px] text-slate-400">
                            {crit.pageReference}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Required Documents */}
            <Card>
              <CardHeader>
                <CardTitle>Required Documents</CardTitle>
                <CardDescription>Documents explicitly requested in the circular</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {extraction.requiredDocuments.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No specific documents listed in the notice.
                  </p>
                ) : (
                  extraction.requiredDocuments.map((doc, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0B192C]">{doc.name}</p>
                        <Badge variant={doc.isMandatory ? "blue" : "neutral"}>
                          {doc.isMandatory ? "Required" : "Optional"}
                        </Badge>
                      </div>
                      {doc.description && (
                        <p className="mt-1 text-xs text-slate-600">{doc.description}</p>
                      )}
                      <div className="mt-2 flex items-start gap-1.5 text-[11px] text-slate-500">
                        <Quote className="mt-0.5 h-3 w-3 shrink-0 text-blue-500" />
                        <span className="italic">&ldquo;{doc.evidenceSnippet}&rdquo;</span>
                        {doc.pageReference && (
                          <span className="ml-auto shrink-0 font-mono text-[10px] text-slate-400">
                            {doc.pageReference}
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Application Process */}
            <Card>
              <CardHeader>
                <CardTitle>Application Process</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {extraction.applicationProcess.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Application steps were not explicitly detailed in the notice.
                  </p>
                ) : (
                  extraction.applicationProcess.map((step) => (
                    <div
                      key={step.stepNumber}
                      className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0B192C] text-[11px] font-bold text-white">
                        {step.stepNumber}
                      </span>
                      <div className="text-xs">
                        <p className="font-medium text-[#0B192C]">{step.instruction}</p>
                        <p className="mt-1 text-[11px] italic text-slate-500">
                          &ldquo;{step.evidenceSnippet}&rdquo;{" "}
                          {step.pageReference ? `(${step.pageReference})` : ""}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Important Conditions */}
            <Card>
              <CardHeader>
                <CardTitle>Important Conditions & Caveats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {extraction.importantConditions.length === 0 ? (
                  <p className="text-xs text-slate-500">No special conditions highlighted.</p>
                ) : (
                  extraction.importantConditions.map((cond, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border p-3 text-xs ${
                        cond.severity === "critical"
                          ? "border-rose-200 bg-rose-50/60 text-rose-950"
                          : cond.severity === "important"
                          ? "border-amber-200 bg-amber-50/50 text-amber-950"
                          : "border-slate-200 bg-slate-50 text-slate-800"
                      }`}
                    >
                      <p className="font-semibold">{cond.condition}</p>
                      <p className="mt-1 text-[11px] opacity-80 italic">
                        &ldquo;{cond.evidenceSnippet}&rdquo;{" "}
                        {cond.pageReference ? `(${cond.pageReference})` : ""}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: ELIGIBILITY BREAKDOWN */}
      {activeTab === "eligibility" && (
        <div className="space-y-6">
          {!eligibility ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-slate-500">
                No eligibility assessment recorded yet.
              </CardContent>
            </Card>
          ) : (
            <>
              <Card>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <CardTitle>Eligibility Decision & Reasoning</CardTitle>
                    <EligibilityBadge status={eligibility.status} />
                  </div>
                  <CardDescription>{eligibility.confidenceNote}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-700">{eligibility.reasoning}</p>
                </CardContent>
              </Card>

              <div className="grid gap-6 lg:grid-cols-3">
                {/* Satisfied */}
                <Card className="border-emerald-200/80">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Satisfied ({eligibility.satisfiedRequirements.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {eligibility.satisfiedRequirements.length === 0 ? (
                      <p className="text-xs text-slate-500">No criteria directly matched yet.</p>
                    ) : (
                      eligibility.satisfiedRequirements.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-3 text-xs"
                        >
                          <p className="font-semibold text-[#0B192C]">{item.criterion}</p>
                          <p className="mt-1 text-emerald-800">Match: {item.profileMatch}</p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                {/* Unsatisfied */}
                <Card className="border-rose-200/80">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-rose-800">
                      <XCircle className="h-4 w-4 text-rose-600" />
                      Not Satisfied ({eligibility.unsatisfiedRequirements.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {eligibility.unsatisfiedRequirements.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No disqualifying mismatches found.
                      </p>
                    ) : (
                      eligibility.unsatisfiedRequirements.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-rose-100 bg-rose-50/50 p-3 text-xs"
                        >
                          <p className="font-semibold text-rose-950">{item.criterion}</p>
                          <p className="mt-1 text-rose-800">
                            Your profile: {item.profileValue} — {item.reason}
                          </p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                {/* Missing Info */}
                <Card className="border-amber-200/80">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-amber-900">
                      <HelpCircle className="h-4 w-4 text-amber-600" />
                      Missing Info ({eligibility.missingInformation.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {eligibility.missingInformation.length === 0 ? (
                      <p className="text-xs text-slate-500">No missing information detected.</p>
                    ) : (
                      eligibility.missingInformation.map((item, idx) => (
                        <div
                          key={idx}
                          className="rounded-lg border border-amber-100 bg-amber-50/50 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-semibold text-amber-950">{item.item}</p>
                            <Badge variant="amber">from {item.source}</Badge>
                          </div>
                          <p className="mt-1 text-amber-900">{item.impact}</p>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 3: ACTION PLAN CHECKLIST */}
      {activeTab === "action_plan" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>Personalized Application Checklist</CardTitle>
                  <CardDescription>
                    {completedTasks} of {tasks.length} tasks completed. Progress is saved
                    automatically.
                  </CardDescription>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800">
                  Manual submission only — agent never auto-submits
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {tasks.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  No tasks generated yet.
                </p>
              ) : (
                tasks.map((task) => {
                  const done = task.status === "completed";
                  return (
                    <div
                      key={task.id}
                      className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                        done
                          ? "border-emerald-200/70 bg-emerald-50/30"
                          : "border-slate-200 bg-white hover:border-slate-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() => onToggleTask(task)}
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        aria-label={`Mark ${task.title} complete`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              done ? "line-through text-slate-400" : "text-[#0B192C]"
                            }`}
                          >
                            {task.title}
                          </span>
                          <Badge
                            variant={
                              task.priority === "high"
                                ? "rose"
                                : task.priority === "medium"
                                ? "amber"
                                : "neutral"
                            }
                          >
                            {task.priority}
                          </Badge>
                          <Badge variant="neutral">{task.category}</Badge>
                        </div>
                        {task.description && (
                          <p className="mt-1 text-xs text-slate-600">{task.description}</p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          {task.dueDate && <span>Due: {formatDateDisplay(task.dueDate)}</span>}
                          {task.evidenceReference && (
                            <span className="truncate">Ref: {task.evidenceReference}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Add custom task */}
              <form
                onSubmit={handleAddTaskSubmit}
                className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3"
              >
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="Add a custom checklist task..."
                  className="h-9 min-w-[200px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-[#0B192C] focus:border-blue-500 focus:outline-none"
                />
                <select
                  value={newTaskCategory}
                  onChange={(e) =>
                    setNewTaskCategory(e.target.value as ApplicationTaskRecord["category"])
                  }
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
                >
                  <option value="step">Step</option>
                  <option value="document">Document</option>
                  <option value="form">Form</option>
                  <option value="verification">Verification</option>
                </select>
                <select
                  value={newTaskPriority}
                  onChange={(e) =>
                    setNewTaskPriority(e.target.value as ApplicationTaskRecord["priority"])
                  }
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <Button type="submit" variant="navy" size="sm" loading={addingTask}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Task
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: NOTICE CHANGE DETECTION */}
      {activeTab === "changes" && (
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-950">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <p className="font-semibold">Manual Re-Check (On-Demand Version Comparison)</p>
              <p className="mt-0.5 text-blue-900">
                NOTICE2ACTION compares revised circulars or addenda that you upload manually against
                stored versions. It does not claim to continuously scrape or monitor external
                websites in the background.
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>Upload Revised Notice (v{opportunity.latestVersionNumber + 1})</CardTitle>
                    <CardDescription>
                      Compare against v{opportunity.latestVersionNumber} to detect deadline,
                      eligibility, document, or process changes.
                    </CardDescription>
                  </div>
                  {mode === "demo" && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setRevInputTab("text");
                        setRevText(SAMPLE_REVISED_NOTICE_TEXT);
                      }}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                      Load Sample Addendum v2
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setRevInputTab("text")}
                    className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                      revInputTab === "text" ? "bg-white text-[#0B192C]" : "text-slate-600"
                    }`}
                  >
                    Paste Revised Text
                  </button>
                  <button
                    type="button"
                    onClick={() => setRevInputTab("pdf")}
                    className={`rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                      revInputTab === "pdf" ? "bg-white text-[#0B192C]" : "text-slate-600"
                    }`}
                  >
                    Upload Revised PDF
                  </button>
                </div>

                {compareError && (
                  <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{compareError}</span>
                  </div>
                )}

                <form onSubmit={handleRunComparison} className="space-y-4">
                  {revInputTab === "pdf" ? (
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-blue-400">
                      <FileUp className="h-6 w-6 text-blue-600" />
                      <p className="mt-2 text-xs font-semibold text-[#0B192C]">
                        {revFile ? revFile.name : "Select revised PDF circular"}
                      </p>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        className="hidden"
                        onChange={(e) => setRevFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                  ) : (
                    <textarea
                      rows={8}
                      value={revText}
                      onChange={(e) => setRevText(e.target.value)}
                      placeholder="Paste revised notice or addendum text here..."
                      className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs text-[#0B192C] focus:border-blue-500 focus:outline-none"
                    />
                  )}

                  <div className="flex justify-end">
                    <Button type="submit" variant="navy" loading={comparing}>
                      <GitCompare className="h-4 w-4" />
                      Compare Versions
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <div className="lg:col-span-5">
              <LiveAgentPanel
                title="Change Detection Agent"
                stages={COMPARISON_STAGES}
                events={compareEvents}
                running={comparing}
                onStop={() => compareAbortRef.current?.abort()}
              />
            </div>
          </div>

          {/* Latest Version Diff Display */}
          {latestDiff && (
            <Card className="border-blue-200">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Detected Changes Report</CardTitle>
                  <Badge variant={latestDiff.hasMaterialChanges ? "amber" : "emerald"}>
                    {latestDiff.hasMaterialChanges ? "Material Changes Found" : "No Material Changes"}
                  </Badge>
                </div>
                <CardDescription>{latestDiff.summary}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { title: "Deadline Changes", items: latestDiff.deadlineChanges },
                  { title: "Eligibility Changes", items: latestDiff.eligibilityChanges },
                  { title: "Required Document Changes", items: latestDiff.documentChanges },
                  { title: "Application Instruction Changes", items: latestDiff.instructionChanges },
                ].map(
                  (section) =>
                    section.items.length > 0 && (
                      <div key={section.title} className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          {section.title}
                        </h4>
                        {section.items.map((chg, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <Badge variant="blue">{chg.changeType}</Badge>
                              <span className="font-semibold text-[#0B192C]">
                                {chg.whyItMatters}
                              </span>
                            </div>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              <div className="rounded-lg border border-rose-100 bg-rose-50/50 p-2">
                                <span className="text-[10px] font-bold uppercase text-rose-700">
                                  Previous
                                </span>
                                <p className="mt-0.5 text-slate-700">
                                  {chg.oldValue || "Not present"}
                                </p>
                              </div>
                              <div className="rounded-lg border border-emerald-100 bg-emerald-50/50 p-2">
                                <span className="text-[10px] font-bold uppercase text-emerald-700">
                                  Revised
                                </span>
                                <p className="mt-0.5 text-slate-700">
                                  {chg.newValue || "Removed"}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )
                )}

                {latestDiff.recommendedActions.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
                    <p className="font-semibold text-amber-950">Recommended Follow-Up Actions</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-amber-900">
                      {latestDiff.recommendedActions.map((act, i) => (
                        <li key={i}>{act}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Version History */}
          <Card>
            <CardHeader>
              <CardTitle>Stored Notice Versions ({versions.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {versions.map((ver) => (
                <div
                  key={ver.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-[#0B192C]">
                      Version {ver.versionNumber}
                    </span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-slate-600">
                      {ver.sourceFilename || ver.sourceType.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Badge variant={ver.analysisProvider === "demo_simulation" ? "amber" : "blue"}>
                      {ver.analysisProvider === "demo_simulation" ? "Demo Simulation" : "Gemini AI"}
                    </Badge>
                    <span>{new Date(ver.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: AUDIT LOG */}
      {activeTab === "audit" && (
        <Card>
          <CardHeader>
            <CardTitle>Opportunity Audit Log</CardTitle>
            <CardDescription>
              Timestamped actions and confirmations for {opportunity.title}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No audit entries recorded for this opportunity yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                    <div>
                      <p className="font-medium text-[#0B192C]">{log.message}</p>
                      <p className="mt-0.5 text-slate-400">
                        {new Date(log.createdAt).toLocaleString()} · {log.actionType}
                      </p>
                    </div>
                    <Badge variant={log.status === "confirmed" ? "blue" : "neutral"}>
                      {log.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Safety Modals */}
      <ConfirmModal
        open={confirmSubmitOpen}
        title="Confirm Application Submitted"
        description={`Did you personally complete and submit "${opportunity.title}" on the official portal? NOTICE2ACTION never submits applications automatically.`}
        confirmLabel="Confirm Submitted"
        loading={updatingStatus}
        onConfirm={handleConfirmSubmission}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      <ConfirmModal
        open={confirmExternalOpen}
        title="Open External Application Portal"
        description={`You are leaving NOTICE2ACTION to visit: ${opportunity.officialUrl}. Verify the domain matches the official organization before entering personal data.`}
        confirmLabel="Open Official Link"
        onConfirm={() => {
          if (opportunity.officialUrl) {
            window.open(opportunity.officialUrl, "_blank", "noopener,noreferrer");
          }
          setConfirmExternalOpen(false);
        }}
        onCancel={() => setConfirmExternalOpen(false)}
      />

      {onDeleteOpportunity && (
        <ConfirmModal
          open={confirmDeleteOpen}
          title="Delete Opportunity Workflow"
          description={`Permanently delete "${opportunity.title}" and all extracted versions, eligibility checks, and checklist tasks?`}
          confirmLabel="Delete Opportunity"
          variant="danger"
          onConfirm={async () => {
            await onDeleteOpportunity();
            setConfirmDeleteOpen(false);
          }}
          onCancel={() => setConfirmDeleteOpen(false)}
        />
      )}
    </div>
  );
}
