import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  EligibilityAssessmentResult,
  ExtractedNotice,
  GeneratedTask,
  NoticeChangeDiff,
  ProfileInput,
} from "@/lib/schemas/notice";
import type {
  AgentActivityLogRecord,
  ApplicationTaskRecord,
  EligibilityRecord,
  GradeScale,
  NoticeVersionRecord,
  OpportunityRecord,
  OpportunityType,
  TrackerStatus,
  UserProfile,
} from "@/types/notice2action";

/* eslint-disable @typescript-eslint/no-explicit-any */

export function mapProfileRow(row: any): UserProfile {
  return {
    id: row.id,
    email: row.email ?? null,
    fullName: row.full_name ?? "",
    educationLevel: row.education_level ?? null,
    college: row.college ?? null,
    courseBranch: row.course_branch ?? null,
    graduationYear: row.graduation_year ?? null,
    skills: Array.isArray(row.skills) ? row.skills : [],
    cgpaOrPercentage: row.cgpa_or_percentage ?? null,
    gradeScale: (row.grade_scale as GradeScale) ?? null,
    preferredOpportunities: Array.isArray(row.preferred_opportunities)
      ? (row.preferred_opportunities as OpportunityType[])
      : [],
    location: row.location ?? null,
    onboardingCompleted: Boolean(row.onboarding_completed),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapOpportunityRow(row: any): OpportunityRecord {
  return {
    id: row.id,
    title: row.title,
    organization: row.organization,
    opportunityType: row.opportunity_type as OpportunityType,
    trackerStatus: row.tracker_status as TrackerStatus,
    deadline: row.deadline ?? null,
    deadlineText: row.deadline_text ?? null,
    officialUrl: row.official_url ?? null,
    latestVersionNumber: row.latest_version_number ?? 1,
    extractedSummary: row.extracted_summary as ExtractedNotice,
    submissionConfirmedAt: row.submission_confirmed_at ?? null,
    notes: row.notes ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapEligibilityRow(row: any): EligibilityRecord {
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    noticeVersionId: row.notice_version_id ?? null,
    status: row.status,
    confidenceNote: row.confidence_note,
    satisfiedRequirements: row.satisfied_requirements ?? [],
    unsatisfiedRequirements: row.unsatisfied_requirements ?? [],
    missingInformation: row.missing_information ?? [],
    reasoning: row.reasoning,
    createdAt: row.created_at,
  };
}

export function mapTaskRow(row: any): ApplicationTaskRecord {
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    title: row.title,
    description: row.description ?? null,
    category: row.category,
    priority: row.priority,
    dueDate: row.due_date ?? null,
    status: row.status,
    completedAt: row.completed_at ?? null,
    evidenceReference: row.evidence_reference ?? null,
    sortOrder: row.sort_order ?? 0,
    createdAt: row.created_at,
  };
}

export function mapVersionRow(row: any): NoticeVersionRecord {
  return {
    id: row.id,
    opportunityId: row.opportunity_id,
    versionNumber: row.version_number,
    sourceType: row.source_type,
    sourceFilename: row.source_filename ?? null,
    rawText: row.raw_text,
    pageCount: row.page_count ?? null,
    extractedData: row.extracted_data as ExtractedNotice,
    diffFromPrevious: (row.diff_from_previous as NoticeChangeDiff) ?? null,
    analysisProvider: row.analysis_provider === "demo_simulation" ? "demo_simulation" : "gemini",
    createdAt: row.created_at,
  };
}

export function mapActivityLogRow(row: any): AgentActivityLogRecord {
  return {
    id: row.id,
    opportunityId: row.opportunity_id ?? null,
    workflowRunId: row.workflow_run_id ?? null,
    actionType: row.action_type,
    stage: row.stage,
    status: row.status,
    message: row.message,
    metadata: row.metadata ?? {},
    createdAt: row.created_at,
  };
}

export async function getProfile(
  supabase: SupabaseClient,
  userId: string
): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch profile: ${error.message}`);
  return data ? mapProfileRow(data) : null;
}

export async function upsertProfile(
  supabase: SupabaseClient,
  userId: string,
  email: string | null,
  input: ProfileInput
): Promise<UserProfile> {
  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: userId,
        email,
        full_name: input.fullName,
        education_level: input.educationLevel,
        college: input.college,
        course_branch: input.courseBranch,
        graduation_year: input.graduationYear,
        skills: input.skills,
        cgpa_or_percentage: input.cgpaOrPercentage || null,
        grade_scale: input.gradeScale || null,
        preferred_opportunities: input.preferredOpportunities,
        location: input.location,
        onboarding_completed: true,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error) throw new Error(`Failed to save profile: ${error.message}`);
  return mapProfileRow(data);
}

export async function listOpportunities(
  supabase: SupabaseClient,
  userId: string
): Promise<OpportunityRecord[]> {
  const { data: oppRows, error: oppErr } = await supabase
    .from("opportunities")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (oppErr) throw new Error(`Failed to load opportunities: ${oppErr.message}`);
  if (!oppRows || oppRows.length === 0) return [];

  const oppIds = oppRows.map((o) => o.id);

  const [{ data: eligRows }, { data: taskRows }] = await Promise.all([
    supabase
      .from("eligibility_assessments")
      .select("*")
      .eq("user_id", userId)
      .in("opportunity_id", oppIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("application_tasks")
      .select("*")
      .eq("user_id", userId)
      .in("opportunity_id", oppIds)
      .order("sort_order", { ascending: true }),
  ]);

  const eligByOpp = new Map<string, EligibilityRecord>();
  for (const row of eligRows || []) {
    if (!eligByOpp.has(row.opportunity_id)) {
      eligByOpp.set(row.opportunity_id, mapEligibilityRow(row));
    }
  }

  const tasksByOpp = new Map<string, ApplicationTaskRecord[]>();
  for (const row of taskRows || []) {
    const list = tasksByOpp.get(row.opportunity_id) || [];
    list.push(mapTaskRow(row));
    tasksByOpp.set(row.opportunity_id, list);
  }

  return oppRows.map((row) => {
    const opp = mapOpportunityRow(row);
    opp.latestEligibility = eligByOpp.get(opp.id) ?? null;
    opp.tasks = tasksByOpp.get(opp.id) ?? [];
    return opp;
  });
}

export async function getOpportunityDetail(
  supabase: SupabaseClient,
  userId: string,
  opportunityId: string
): Promise<OpportunityRecord | null> {
  const { data: oppRow, error } = await supabase
    .from("opportunities")
    .select("*")
    .eq("id", opportunityId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new Error(`Failed to load opportunity: ${error.message}`);
  if (!oppRow) return null;

  const [{ data: versions }, { data: eligibilities }, { data: tasks }] = await Promise.all([
    supabase
      .from("notice_versions")
      .select("*")
      .eq("opportunity_id", opportunityId)
      .eq("user_id", userId)
      .order("version_number", { ascending: false }),
    supabase
      .from("eligibility_assessments")
      .select("*")
      .eq("opportunity_id", opportunityId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("application_tasks")
      .select("*")
      .eq("opportunity_id", opportunityId)
      .eq("user_id", userId)
      .order("sort_order", { ascending: true }),
  ]);

  const opp = mapOpportunityRow(oppRow);
  opp.versions = (versions || []).map(mapVersionRow);
  opp.latestEligibility =
    eligibilities && eligibilities.length > 0 ? mapEligibilityRow(eligibilities[0]) : null;
  opp.tasks = (tasks || []).map(mapTaskRow);
  return opp;
}

export async function createOpportunityWorkflowResult(
  supabase: SupabaseClient,
  params: {
    userId: string;
    sourceType: "pdf" | "text";
    sourceFilename: string | null;
    rawText: string;
    pageCount: number | null;
    extraction: ExtractedNotice;
    eligibility: EligibilityAssessmentResult;
    tasks: GeneratedTask[];
    profileSnapshot: UserProfile;
  }
): Promise<OpportunityRecord> {
  const {
    userId,
    sourceType,
    sourceFilename,
    rawText,
    pageCount,
    extraction,
    eligibility,
    tasks,
    profileSnapshot,
  } = params;

  const { data: oppRow, error: oppErr } = await supabase
    .from("opportunities")
    .insert({
      user_id: userId,
      title: extraction.opportunityName,
      organization: extraction.organization,
      opportunity_type: extraction.opportunityType,
      tracker_status: "Reviewing",
      deadline: extraction.deadline,
      deadline_text: extraction.deadlineText,
      official_url: extraction.officialUrl,
      latest_version_number: 1,
      extracted_summary: extraction,
    })
    .select("*")
    .single();

  if (oppErr || !oppRow) {
    throw new Error(`Failed to create opportunity: ${oppErr?.message}`);
  }

  const { data: versionRow, error: verErr } = await supabase
    .from("notice_versions")
    .insert({
      opportunity_id: oppRow.id,
      user_id: userId,
      version_number: 1,
      source_type: sourceType,
      source_filename: sourceFilename,
      raw_text: rawText,
      page_count: pageCount,
      extracted_data: extraction,
      diff_from_previous: null,
      analysis_provider: "gemini",
    })
    .select("*")
    .single();

  if (verErr || !versionRow) {
    throw new Error(`Failed to save notice version: ${verErr?.message}`);
  }

  const { data: eligRow, error: eligErr } = await supabase
    .from("eligibility_assessments")
    .insert({
      opportunity_id: oppRow.id,
      notice_version_id: versionRow.id,
      user_id: userId,
      status: eligibility.status,
      confidence_note: eligibility.confidenceNote,
      satisfied_requirements: eligibility.satisfiedRequirements,
      unsatisfied_requirements: eligibility.unsatisfiedRequirements,
      missing_information: eligibility.missingInformation,
      reasoning: eligibility.reasoning,
      profile_snapshot: profileSnapshot,
    })
    .select("*")
    .single();

  if (eligErr) {
    throw new Error(`Failed to save eligibility assessment: ${eligErr.message}`);
  }

  const taskInserts = tasks.map((t, index) => ({
    opportunity_id: oppRow.id,
    user_id: userId,
    title: t.title,
    description: t.description,
    category: t.category,
    priority: t.priority,
    due_date: t.dueDate,
    status: "pending",
    evidence_reference: t.evidenceReference,
    sort_order: index + 1,
  }));

  const { data: taskRows, error: taskErr } = await supabase
    .from("application_tasks")
    .insert(taskInserts)
    .select("*");

  if (taskErr) {
    throw new Error(`Failed to save action plan tasks: ${taskErr.message}`);
  }

  const opportunity = mapOpportunityRow(oppRow);
  opportunity.versions = [mapVersionRow(versionRow)];
  opportunity.latestEligibility = eligRow ? mapEligibilityRow(eligRow) : null;
  opportunity.tasks = (taskRows || []).map(mapTaskRow);
  return opportunity;
}

export async function insertActivityLog(
  supabase: SupabaseClient,
  params: {
    userId: string;
    opportunityId?: string | null;
    workflowRunId?: string | null;
    actionType: string;
    stage: string;
    status: "started" | "completed" | "paused" | "aborted" | "failed" | "confirmed";
    message: string;
    metadata?: Record<string, unknown>;
  }
) {
  const { error } = await supabase.from("agent_activity_logs").insert({
    user_id: params.userId,
    opportunity_id: params.opportunityId ?? null,
    workflow_run_id: params.workflowRunId ?? null,
    action_type: params.actionType,
    stage: params.stage,
    status: params.status,
    message: params.message,
    metadata: params.metadata ?? {},
  });
  if (error) {
    console.error("Failed to record activity log:", error.message);
  }
}

export async function listActivityLogs(
  supabase: SupabaseClient,
  userId: string,
  opportunityId?: string
): Promise<AgentActivityLogRecord[]> {
  let query = supabase
    .from("agent_activity_logs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (opportunityId) {
    query = query.eq("opportunity_id", opportunityId);
  }

  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch activity logs: ${error.message}`);
  return (data || []).map(mapActivityLogRow);
}
