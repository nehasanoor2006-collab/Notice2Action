"use client";

import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  OctagonX,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import type { AgentWorkflowStage, LiveAgentEvent } from "@/types/notice2action";

export interface StageDescriptor {
  key: AgentWorkflowStage;
  label: string;
}

export const ANALYSIS_STAGES: StageDescriptor[] = [
  { key: "reading_notice", label: "Reading uploaded notice" },
  { key: "extracting_requirements", label: "Extracting requirements" },
  { key: "checking_profile", label: "Checking user profile" },
  { key: "assessing_eligibility", label: "Assessing eligibility" },
  { key: "creating_action_plan", label: "Creating action plan" },
  { key: "saving_results", label: "Saving results" },
];

export const COMPARISON_STAGES: StageDescriptor[] = [
  { key: "reading_notice", label: "Reading revised notice" },
  { key: "extracting_requirements", label: "Extracting revised requirements" },
  { key: "comparing_versions", label: "Comparing notice versions" },
  { key: "assessing_eligibility", label: "Re-assessing eligibility" },
  { key: "saving_results", label: "Saving version diff" },
];

interface LiveAgentPanelProps {
  stages?: StageDescriptor[];
  events: LiveAgentEvent[];
  running: boolean;
  onStop?: () => void;
  title?: string;
}

export function LiveAgentPanel({
  stages = ANALYSIS_STAGES,
  events,
  running,
  onStop,
  title = "Live Agent Activity",
}: LiveAgentPanelProps) {
  const stageStatus = new Map<AgentWorkflowStage, "pending" | "started" | "completed" | "failed" | "aborted">();
  for (const st of stages) stageStatus.set(st.key, "pending");
  for (const ev of events) {
    if (ev.stage && ev.status) {
      stageStatus.set(ev.stage, ev.status);
    }
  }

  const terminalEvent = [...events]
    .reverse()
    .find((e) => e.type === "complete" || e.type === "error" || e.type === "aborted");

  return (
    <Card className="border-slate-200/90">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                running
                  ? "bg-blue-600 animate-agent-pulse"
                  : terminalEvent?.type === "complete"
                  ? "bg-emerald-500"
                  : terminalEvent?.type === "error"
                  ? "bg-rose-500"
                  : terminalEvent?.type === "aborted"
                  ? "bg-amber-500"
                  : "bg-slate-300"
              }`}
            />
            {title}
          </CardTitle>
          <CardDescription>
            {running
              ? "Streaming real backend operations..."
              : terminalEvent
              ? terminalEvent.message
              : "Waiting for workflow execution."}
          </CardDescription>
        </div>

        {running && onStop && (
          <Button variant="danger" size="sm" onClick={onStop}>
            <OctagonX className="h-3.5 w-3.5" />
            Stop Agent
          </Button>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Pipeline Checklist */}
        <div className="space-y-2">
          {stages.map((st) => {
            const state = stageStatus.get(st.key) || "pending";
            return (
              <div
                key={st.key}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition-colors ${
                  state === "started"
                    ? "border-blue-200 bg-blue-50/70 text-blue-900"
                    : state === "completed"
                    ? "border-emerald-200/80 bg-emerald-50/40 text-[#0B192C]"
                    : state === "aborted" || state === "failed"
                    ? "border-rose-200 bg-rose-50/60 text-rose-900"
                    : "border-slate-100 bg-slate-50/60 text-slate-500"
                }`}
              >
                <div className="flex items-center gap-2.5 font-medium">
                  {state === "started" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-600" />
                  ) : state === "completed" ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  ) : state === "aborted" ? (
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                  ) : state === "failed" ? (
                    <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-slate-300" />
                  )}
                  <span>{st.label}</span>
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider opacity-75">
                  {state}
                </span>
              </div>
            );
          })}
        </div>

        {/* Event Log */}
        {events.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-950 p-3 text-[11px] font-mono text-slate-200">
            <div className="mb-1.5 text-[10px] uppercase tracking-wider text-slate-400">
              Backend Event Stream
            </div>
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {events.map((ev, idx) => (
                <div key={`${ev.timestamp}-${idx}`} className="flex gap-2 leading-relaxed">
                  <span className="shrink-0 text-slate-500">
                    {new Date(ev.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                      second: "2-digit",
                    })}
                  </span>
                  <span
                    className={
                      ev.type === "error"
                        ? "text-rose-400"
                        : ev.type === "aborted"
                        ? "text-amber-300"
                        : ev.type === "complete"
                        ? "text-emerald-400"
                        : "text-slate-200"
                    }
                  >
                    {ev.message}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
