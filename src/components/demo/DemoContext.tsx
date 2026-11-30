"use client";

import { createContext, useContext, useEffect, useState } from "react";
import {
  DEMO_ACTIVITY_LOGS,
  DEMO_OPPORTUNITIES,
  DEMO_PROFILE,
} from "@/lib/demo/sample-data";
import type { NoticeChangeDiff, ProfileInput } from "@/lib/schemas/notice";
import type {
  AgentActivityLogRecord,
  ApplicationTaskRecord,
  EligibilityRecord,
  NoticeVersionRecord,
  OpportunityRecord,
  TrackerStatus,
  UserProfile,
} from "@/types/notice2action";

interface DemoState {
  profile: UserProfile;
  opportunities: OpportunityRecord[];
  activityLogs: AgentActivityLogRecord[];
}

interface DemoContextValue extends DemoState {
  hydrated: boolean;
  saveProfile: (input: ProfileInput) => Promise<void>;
  addOpportunity: (opportunity: OpportunityRecord) => void;
  updateStatus: (
    opportunityId: string,
    status: TrackerStatus,
    submissionConfirmed?: boolean
  ) => Promise<void>;
  toggleTask: (opportunityId: string, task: ApplicationTaskRecord) => Promise<void>;
  addTask: (
    opportunityId: string,
    payload: {
      title: string;
      category: ApplicationTaskRecord["category"];
      priority: ApplicationTaskRecord["priority"];
      dueDate: string | null;
    }
  ) => Promise<void>;
  deleteOpportunity: (opportunityId: string) => Promise<void>;
  recordVersionComparison: (
    opportunityId: string,
    payload: {
      version: NoticeVersionRecord;
      diff: NoticeChangeDiff;
      eligibility: EligibilityRecord | null;
    }
  ) => void;
  resetDemo: () => void;
}

const STORAGE_KEY = "notice2action_demo_v1";

function createInitialState(): DemoState {
  return {
    profile: DEMO_PROFILE,
    opportunities: DEMO_OPPORTUNITIES,
    activityLogs: DEMO_ACTIVITY_LOGS,
  };
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoState>(createInitialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed && parsed.profile && Array.isArray(parsed.opportunities)) {
          setState(parsed);
        }
      }
    } catch {
      // Fall back to fresh demo state
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state, hydrated]);

  async function saveProfile(input: ProfileInput) {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        fullName: input.fullName,
        educationLevel: input.educationLevel,
        college: input.college,
        courseBranch: input.courseBranch,
        graduationYear: input.graduationYear,
        skills: input.skills,
        cgpaOrPercentage: input.cgpaOrPercentage ?? null,
        gradeScale: input.gradeScale ?? null,
        preferredOpportunities: input.preferredOpportunities,
        location: input.location,
        onboardingCompleted: true,
        updatedAt: now,
      },
      activityLogs: [
        {
          id: `demo-log-${Date.now()}`,
          opportunityId: null,
          workflowRunId: null,
          actionType: "profile_update",
          stage: "checking_profile",
          status: "completed",
          message: `[Demo] Updated demo profile for ${input.fullName}.`,
          metadata: {},
          createdAt: now,
        },
        ...prev.activityLogs,
      ],
    }));
  }

  function addOpportunity(opportunity: OpportunityRecord) {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      opportunities: [opportunity, ...prev.opportunities],
      activityLogs: [
        {
          id: `demo-log-${Date.now()}`,
          opportunityId: opportunity.id,
          workflowRunId: null,
          actionType: "notice_analysis",
          stage: "saving_results",
          status: "completed",
          message: `[Demo] Analyzed "${opportunity.title}" (${opportunity.latestEligibility?.status ?? "pending"}).`,
          metadata: {
            provider: opportunity.versions?.[0]?.analysisProvider ?? "demo_simulation",
          },
          createdAt: now,
        },
        ...prev.activityLogs,
      ],
    }));
  }

  async function updateStatus(
    opportunityId: string,
    status: TrackerStatus,
    submissionConfirmed?: boolean
  ) {
    if (status === "Submitted" && !submissionConfirmed) {
      throw new Error("Explicit user confirmation is required before marking Submitted.");
    }
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.opportunities.find((o) => o.id === opportunityId);
      return {
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId
            ? {
                ...o,
                trackerStatus: status,
                submissionConfirmedAt:
                  status === "Submitted" ? now : o.submissionConfirmedAt,
                updatedAt: now,
              }
            : o
        ),
        activityLogs: [
          {
            id: `demo-log-${Date.now()}`,
            opportunityId,
            workflowRunId: null,
            actionType:
              status === "Submitted" ? "safety_confirmation" : "status_change",
            stage: "tracker_update",
            status: status === "Submitted" ? "confirmed" : "completed",
            message:
              status === "Submitted"
                ? `[Demo] User confirmed manual submission of "${target?.title ?? "Opportunity"}".`
                : `[Demo] Updated status of "${target?.title ?? "Opportunity"}" to ${status}.`,
            metadata: { status },
            createdAt: now,
          },
          ...prev.activityLogs,
        ],
      };
    });
  }

  async function toggleTask(opportunityId: string, task: ApplicationTaskRecord) {
    const nextStatus = task.status === "completed" ? "pending" : "completed";
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === opportunityId
          ? {
              ...o,
              tasks: (o.tasks || []).map((t) =>
                t.id === task.id
                  ? {
                      ...t,
                      status: nextStatus,
                      completedAt: nextStatus === "completed" ? now : null,
                    }
                  : t
              ),
            }
          : o
      ),
      activityLogs: [
        {
          id: `demo-log-${Date.now()}`,
          opportunityId,
          workflowRunId: null,
          actionType: "task_update",
          stage: "action_plan",
          status: "completed",
          message: `[Demo] Marked task "${task.title}" as ${nextStatus}.`,
          metadata: {},
          createdAt: now,
        },
        ...prev.activityLogs,
      ],
    }));
  }

  async function addTask(
    opportunityId: string,
    payload: {
      title: string;
      category: ApplicationTaskRecord["category"];
      priority: ApplicationTaskRecord["priority"];
      dueDate: string | null;
    }
  ) {
    const now = new Date().toISOString();
    const newTask: ApplicationTaskRecord = {
      id: `demo-task-${Date.now()}`,
      opportunityId,
      title: payload.title,
      description: null,
      category: payload.category,
      priority: payload.priority,
      dueDate: payload.dueDate,
      status: "pending",
      completedAt: null,
      evidenceReference: "Added manually",
      sortOrder: 99,
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === opportunityId
          ? { ...o, tasks: [...(o.tasks || []), newTask] }
          : o
      ),
    }));
  }

  async function deleteOpportunity(opportunityId: string) {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.filter((o) => o.id !== opportunityId),
    }));
  }

  function recordVersionComparison(
    opportunityId: string,
    payload: {
      version: NoticeVersionRecord;
      diff: NoticeChangeDiff;
      eligibility: EligibilityRecord | null;
    }
  ) {
    const now = new Date().toISOString();
    setState((prev) => {
      const target = prev.opportunities.find((o) => o.id === opportunityId);
      return {
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === opportunityId
            ? {
                ...o,
                deadline: payload.version.extractedData.deadline,
                deadlineText: payload.version.extractedData.deadlineText,
                officialUrl: payload.version.extractedData.officialUrl,
                latestVersionNumber: payload.version.versionNumber,
                extractedSummary: payload.version.extractedData,
                latestEligibility: payload.eligibility ?? o.latestEligibility,
                versions: [payload.version, ...(o.versions || [])],
                updatedAt: now,
              }
            : o
        ),
        activityLogs: [
          {
            id: `demo-log-${Date.now()}`,
            opportunityId,
            workflowRunId: null,
            actionType: "change_detection",
            stage: "comparing_versions",
            status: "completed",
            message: `[Demo] Compared v${payload.version.versionNumber} for "${target?.title ?? "Opportunity"}": ${payload.diff.summary}`,
            metadata: { hasMaterialChanges: payload.diff.hasMaterialChanges },
            createdAt: now,
          },
          ...prev.activityLogs,
        ],
      };
    });
  }

  function resetDemo() {
    const fresh = createInitialState();
    setState(fresh);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }

  return (
    <DemoContext.Provider
      value={{
        ...state,
        hydrated,
        saveProfile,
        addOpportunity,
        updateStatus,
        toggleTask,
        addTask,
        deleteOpportunity,
        recordVersionComparison,
        resetDemo,
      }}
    >
      {children}
    </DemoContext.Provider>
  );
}

export function useDemoWorkspace() {
  const ctx = useContext(DemoContext);
  if (!ctx) {
    throw new Error("useDemoWorkspace must be used inside DemoWorkspaceProvider");
  }
  return ctx;
}
