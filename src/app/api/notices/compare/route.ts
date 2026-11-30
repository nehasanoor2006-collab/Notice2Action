import { NextResponse } from "next/server";
import {
  AgentAbortedError,
  assessEligibilityWithGemini,
  compareNoticesWithGemini,
  extractNoticeWithGemini,
} from "@/lib/ai/gemini";
import { isGeminiConfigured } from "@/lib/env";
import { formatSseEvent, parseNoticeInputFromFormData } from "@/lib/sse";
import {
  getOpportunityDetail,
  getProfile,
  insertActivityLog,
  mapEligibilityRow,
  mapVersionRow,
} from "@/lib/supabase/db";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AgentWorkflowStage, LiveAgentEvent, UserProfile } from "@/types/notice2action";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: "GEMINI_API_KEY is not configured for live notice comparison." },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const opportunityId = formData.get("opportunityId");
  if (typeof opportunityId !== "string" || !opportunityId) {
    return NextResponse.json({ error: "Missing opportunityId." }, { status: 400 });
  }

  const workflowRunId = crypto.randomUUID();
  const signal = request.signal;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const emit = (event: Omit<LiveAgentEvent, "timestamp">) => {
        try {
          controller.enqueue(
            formatSseEvent({
              ...event,
              timestamp: new Date().toISOString(),
            })
          );
        } catch {
          // ignore
        }
      };

      const emitStage = (
        stage: AgentWorkflowStage,
        status: "started" | "completed" | "failed" | "aborted",
        message: string
      ) => emit({ type: "stage", stage, status, message });

      try {
        emitStage("reading_notice", "started", "Loading previous notice version and parsing revised notice...");
        const existing = await getOpportunityDetail(supabase, user.id, opportunityId);
        if (!existing || !existing.versions || existing.versions.length === 0) {
          throw new Error("Opportunity or baseline notice version not found.");
        }
        const latestVersion = existing.versions[0];
        const parsedNew = await parseNoticeInputFromFormData(formData);
        if (signal.aborted) throw new AgentAbortedError();
        emitStage("reading_notice", "completed", "Revised notice parsed successfully.");

        emitStage("extracting_requirements", "started", "Extracting revised notice fields with Gemini...");
        const newExtraction = await extractNoticeWithGemini(parsedNew.rawText, signal);
        emitStage("extracting_requirements", "completed", "Revised notice fields extracted.");

        emitStage("comparing_versions", "started", `Comparing v${latestVersion.versionNumber} with revised notice...`);
        const diff = await compareNoticesWithGemini(
          latestVersion.extractedData,
          latestVersion.rawText,
          newExtraction,
          parsedNew.rawText,
          signal
        );
        emitStage(
          "comparing_versions",
          "completed",
          diff.hasMaterialChanges
            ? "Detected material changes between versions."
            : "No material changes detected."
        );

        emitStage("assessing_eligibility", "started", "Re-checking eligibility against your profile...");
        const profile: UserProfile = (await getProfile(supabase, user.id)) ?? {
          id: user.id,
          email: user.email ?? null,
          fullName: "Applicant",
          educationLevel: null,
          college: null,
          courseBranch: null,
          graduationYear: null,
          skills: [],
          cgpaOrPercentage: null,
          gradeScale: null,
          preferredOpportunities: [],
          location: null,
          onboardingCompleted: false,
        };
        const newEligibility = await assessEligibilityWithGemini(newExtraction, profile, signal);
        emitStage("assessing_eligibility", "completed", `Updated eligibility: ${newEligibility.status}.`);

        emitStage("saving_results", "started", "Saving revised version, diff, and updated eligibility...");
        const nextVersionNumber = latestVersion.versionNumber + 1;

        const { data: versionRow, error: verErr } = await supabase
          .from("notice_versions")
          .insert({
            opportunity_id: opportunityId,
            user_id: user.id,
            version_number: nextVersionNumber,
            source_type: parsedNew.sourceType,
            source_filename: parsedNew.sourceFilename,
            raw_text: parsedNew.rawText,
            page_count: parsedNew.pageCount,
            extracted_data: newExtraction,
            diff_from_previous: diff,
            analysis_provider: "gemini",
          })
          .select("*")
          .single();

        if (verErr || !versionRow) {
          throw new Error(`Failed to store notice version: ${verErr?.message}`);
        }

        const { data: eligRow } = await supabase
          .from("eligibility_assessments")
          .insert({
            opportunity_id: opportunityId,
            notice_version_id: versionRow.id,
            user_id: user.id,
            status: newEligibility.status,
            confidence_note: newEligibility.confidenceNote,
            satisfied_requirements: newEligibility.satisfiedRequirements,
            unsatisfied_requirements: newEligibility.unsatisfiedRequirements,
            missing_information: newEligibility.missingInformation,
            reasoning: newEligibility.reasoning,
            profile_snapshot: profile,
          })
          .select("*")
          .single();

        await supabase
          .from("opportunities")
          .update({
            deadline: newExtraction.deadline,
            deadline_text: newExtraction.deadlineText,
            official_url: newExtraction.officialUrl,
            latest_version_number: nextVersionNumber,
            extracted_summary: newExtraction,
          })
          .eq("id", opportunityId)
          .eq("user_id", user.id);

        await insertActivityLog(supabase, {
          userId: user.id,
          opportunityId,
          workflowRunId,
          actionType: "change_detection",
          stage: "comparing_versions",
          status: "completed",
          message: `Manual re-check v${nextVersionNumber} for "${existing.title}": ${diff.summary}`,
          metadata: {
            versionNumber: nextVersionNumber,
            hasMaterialChanges: diff.hasMaterialChanges,
          },
        });

        emitStage("saving_results", "completed", `Saved version v${nextVersionNumber}.`);
        emit({
          type: "complete",
          message: "Version comparison complete.",
          data: {
            version: mapVersionRow(versionRow),
            diff,
            eligibility: eligRow ? mapEligibilityRow(eligRow) : null,
            extraction: newExtraction,
          },
        });
      } catch (err) {
        if (err instanceof AgentAbortedError || signal.aborted) {
          emit({ type: "aborted", message: "Change detection workflow stopped by user." });
        } else {
          emit({
            type: "error",
            message: err instanceof Error ? err.message : "Failed to compare notices.",
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // ignore
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
