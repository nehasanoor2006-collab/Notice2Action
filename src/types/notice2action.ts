import type {
  ELIGIBILITY_STATUSES,
  ExtractedNotice,
  EligibilityAssessmentResult,
  GRADE_SCALES,
  NoticeChangeDiff,
  OPPORTUNITY_TYPES,
  TRACKER_STATUSES,
} from "@/lib/schemas/notice";

export type OpportunityType = (typeof OPPORTUNITY_TYPES)[number];
export type TrackerStatus = (typeof TRACKER_STATUSES)[number];
export type EligibilityStatus = (typeof ELIGIBILITY_STATUSES)[number];
export type GradeScale = (typeof GRADE_SCALES)[number];

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string;
  educationLevel: string | null;
  college: string | null;
  courseBranch: string | null;
  graduationYear: number | null;
  skills: string[];
  cgpaOrPercentage: string | null;
  gradeScale: GradeScale | null;
  preferredOpportunities: OpportunityType[];
  location: string | null;
  onboardingCompleted: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface NoticeVersionRecord {
  id: string;
  opportunityId: string;
  versionNumber: number;
  sourceType: "pdf" | "text";
  sourceFilename: string | null;
  rawText: string;
  pageCount: number | null;
  extractedData: ExtractedNotice;
  diffFromPrevious: NoticeChangeDiff | null;
  analysisProvider: "gemini" | "demo_simulation";
  createdAt: string;
}

export interface EligibilityRecord extends EligibilityAssessmentResult {
  id: string;
  opportunityId: string;
  noticeVersionId: string | null;
  createdAt: string;
}

export interface ApplicationTaskRecord {
  id: string;
  opportunityId: string;
  title: string;
  description: string | null;
  category: "document" | "form" | "step" | "verification";
  priority: "high" | "medium" | "low";
  dueDate: string | null;
  status: "pending" | "in_progress" | "completed";
  completedAt: string | null;
  evidenceReference: string | null;
  sortOrder: number;
  createdAt: string;
}

export interface AgentActivityLogRecord {
  id: string;
  opportunityId: string | null;
  workflowRunId: string | null;
  actionType: string;
  stage: string;
  status: "started" | "completed" | "paused" | "aborted" | "failed" | "confirmed";
  message: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface OpportunityRecord {
  id: string;
  title: string;
  organization: string;
  opportunityType: OpportunityType;
  trackerStatus: TrackerStatus;
  deadline: string | null;
  deadlineText: string | null;
  officialUrl: string | null;
  latestVersionNumber: number;
  extractedSummary: ExtractedNotice;
  submissionConfirmedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  latestEligibility?: EligibilityRecord | null;
  tasks?: ApplicationTaskRecord[];
  versions?: NoticeVersionRecord[];
}

export type AgentWorkflowStage =
  | "reading_notice"
  | "extracting_requirements"
  | "checking_profile"
  | "assessing_eligibility"
  | "creating_action_plan"
  | "saving_results"
  | "comparing_versions";

export interface LiveAgentEvent {
  type: "stage" | "complete" | "error" | "aborted";
  stage?: AgentWorkflowStage;
  status?: "started" | "completed" | "failed" | "aborted";
  message: string;
  timestamp: string;
  detail?: string;
  data?: unknown;
}
