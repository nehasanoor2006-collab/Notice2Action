import { NextResponse } from "next/server";
import {
  AgentAbortedError,
  assessEligibilityWithGemini,
  extractNoticeWithGemini,
  generateActionPlanWithGemini,
} from "@/lib/ai/gemini";
import { isGeminiConfigured } from "@/lib/env";
import { formatSseEvent, parseNoticeInputFromFormData } from "@/lib/sse";
import {
  createOpportunityWorkflowResult,
  getProfile,
  insertActivityLog,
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
      {
        error:
          "GEMINI_API_KEY is not configured on the server. Add it to .env.local to run live AI analysis, or try Demo Mode.",
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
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
          // Stream may already be closed if client aborted
        }
      };

      const emitStage = (
        stage: AgentWorkflowStage,
        status: "started" | "completed" | "failed" | "aborted",
        message: string,
        detail?: string
      ) => emit({ type: "stage", stage, status, message, detail });

      try {
        // 1. Reading uploaded notice
        emitStage("reading_notice", "started", "Reading uploaded notice and extracting text...");
        await insertActivityLog(supabase, {
          userId: user.id,
          workflowRunId,
          actionType: "notice_analysis",
          stage: "reading_notice",
          status: "started",
          message: "Started notice analysis workflow.",
        });

        const parsedInput = await parseNoticeInputFromFormData(formData);
        if (signal.aborted) throw new AgentAbortedError();

        emitStage(
          "reading_notice",
          "completed",
          `Extracted ${parsedInput.rawText.length.toLocaleString()} characters from ${
            parsedInput.sourceType === "pdf"
              ? `${parsedInput.sourceFilename} (${parsedInput.pageCount} page${
                  parsedInput.pageCount === 1 ? "" : "s"
                })`
              : "pasted notice text"
          }.`
        );

        // 2. Extracting requirements via Gemini
        emitStage(
          "extracting_requirements",
          "started",
          "Extracting structured opportunity details and evidence with Gemini..."
        );
        const extraction = await extractNoticeWithGemini(parsedInput.rawText, signal);
        emitStage(
          "extracting_requirements",
          "completed",
          `Extracted "${extraction.opportunityName}" (${extraction.eligibilityCriteria.length} criteria, ${extraction.requiredDocuments.length} documents).`
        );

        // 3. Checking user profile
        emitStage("checking_profile", "started", "Loading saved applicant profile...");
        const profile: UserProfile = (await getProfile(supabase, user.id)) ?? {
          id: user.id,
          email: user.email ?? null,
          fullName: (user.user_metadata?.full_name as string) || "Applicant",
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
        if (signal.aborted) throw new AgentAbortedError();
        emitStage(
          "checking_profile",
          "completed",
          profile.onboardingCompleted
            ? `Loaded profile for ${profile.fullName} (${profile.skills.length} skills).`
            : "Loaded incomplete profile — missing fields will be flagged honestly."
        );

        // 4. Assessing eligibility
        emitStage(
          "assessing_eligibility",
          "started",
          "Evaluating eligibility criteria against your profile..."
        );
        const eligibility = await assessEligibilityWithGemini(extraction, profile, signal);
        emitStage(
          "assessing_eligibility",
          "completed",
          `Eligibility status: ${eligibility.status.replace(/_/g, " ")} (${eligibility.satisfiedRequirements.length} matched, ${eligibility.missingInformation.length} missing).`
        );

        // 5. Creating action plan
        emitStage(
          "creating_action_plan",
          "started",
          "Generating personalized, prioritized application action plan..."
        );
        const tasks = await generateActionPlanWithGemini(
          extraction,
          eligibility,
          profile,
          signal
        );
        emitStage(
          "creating_action_plan",
          "completed",
          `Created ${tasks.length} actionable checklist items.`
        );

        // 6. Saving results
        emitStage(
          "saving_results",
          "started",
          "Saving opportunity, evidence, eligibility, and tasks to database..."
        );
        const savedOpportunity = await createOpportunityWorkflowResult(supabase, {
          userId: user.id,
          sourceType: parsedInput.sourceType,
          sourceFilename: parsedInput.sourceFilename,
          rawText: parsedInput.rawText,
          pageCount: parsedInput.pageCount,
          extraction,
          eligibility,
          tasks,
          profileSnapshot: profile,
        });

        await insertActivityLog(supabase, {
          userId: user.id,
          opportunityId: savedOpportunity.id,
          workflowRunId,
          actionType: "notice_analysis",
          stage: "saving_results",
          status: "completed",
          message: `Completed analysis for "${savedOpportunity.title}" (${eligibility.status}).`,
          metadata: {
            opportunityType: savedOpportunity.opportunityType,
            tasksCreated: tasks.length,
            eligibilityStatus: eligibility.status,
          },
        });

        emitStage("saving_results", "completed", "All workflow records saved safely.");
        emit({
          type: "complete",
          message: "Notice analysis complete.",
          data: { opportunity: savedOpportunity },
        });
      } catch (err) {
        if (err instanceof AgentAbortedError || signal.aborted) {
          await insertActivityLog(supabase, {
            userId: user.id,
            workflowRunId,
            actionType: "workflow_aborted",
            stage: "aborted",
            status: "aborted",
            message: "Notice analysis workflow was paused/stopped by user before completion.",
          });
          emit({
            type: "aborted",
            message: "Agent workflow stopped by user. No partial opportunity was saved.",
          });
        } else {
          const message = err instanceof Error ? err.message : "Notice analysis failed.";
          await insertActivityLog(supabase, {
            userId: user.id,
            workflowRunId,
            actionType: "notice_analysis",
            stage: "error",
            status: "failed",
            message: `Workflow error: ${message}`,
          });
          emit({
            type: "error",
            message,
          });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // ignore already closed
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
