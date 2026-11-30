import { NextResponse } from "next/server";
import {
  AgentAbortedError,
  assessEligibilityWithGemini,
  extractNoticeWithGemini,
  generateActionPlanWithGemini,
} from "@/lib/ai/gemini";
import { DEMO_PROFILE } from "@/lib/demo/sample-data";
import {
  simulateDemoActionPlan,
  simulateDemoEligibility,
  simulateDemoExtraction,
} from "@/lib/demo/simulator";
import { isGeminiConfigured } from "@/lib/env";
import { formatSseEvent, parseNoticeInputFromFormData } from "@/lib/sse";
import type {
  AgentWorkflowStage,
  ApplicationTaskRecord,
  EligibilityRecord,
  LiveAgentEvent,
  NoticeVersionRecord,
  OpportunityRecord,
  UserProfile,
} from "@/types/notice2action";

export const runtime = "nodejs";

function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new AgentAbortedError());
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new AgentAbortedError());
      },
      { once: true }
    );
  });
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  let profile: UserProfile = DEMO_PROFILE;
  const profileJson = formData.get("profileJson");
  if (typeof profileJson === "string" && profileJson.trim().length > 0) {
    try {
      profile = JSON.parse(profileJson) as UserProfile;
    } catch {
      profile = DEMO_PROFILE;
    }
  }

  const useLiveGemini = isGeminiConfigured() && formData.get("preferSimulation") !== "true";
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
          // ignore closed
        }
      };

      const emitStage = (
        stage: AgentWorkflowStage,
        status: "started" | "completed" | "failed" | "aborted",
        message: string
      ) => emit({ type: "stage", stage, status, message });

      try {
        emitStage("reading_notice", "started", "Reading uploaded notice and extracting text...");
        const parsedInput = await parseNoticeInputFromFormData(formData);
        if (signal.aborted) throw new AgentAbortedError();
        emitStage(
          "reading_notice",
          "completed",
          `Extracted ${parsedInput.rawText.length.toLocaleString()} characters (${parsedInput.pageCount ?? 1} page${
            parsedInput.pageCount === 1 ? "" : "s"
          }).`
        );

        emitStage(
          "extracting_requirements",
          "started",
          useLiveGemini
            ? "Extracting requirements using Gemini API (Demo Session)..."
            : "[Demo Simulation] Parsing requirements from notice text (no GEMINI_API_KEY configured)..."
        );

        const extraction = useLiveGemini
          ? await extractNoticeWithGemini(parsedInput.rawText, signal)
          : (await sleepWithAbort(350, signal), simulateDemoExtraction(parsedInput.rawText));

        emitStage(
          "extracting_requirements",
          "completed",
          `Extracted "${extraction.opportunityName}" (${extraction.eligibilityCriteria.length} criteria, ${extraction.requiredDocuments.length} documents).`
        );

        emitStage("checking_profile", "started", "Checking demo applicant profile...");
        await sleepWithAbort(200, signal);
        emitStage(
          "checking_profile",
          "completed",
          `Checked demo profile for ${profile.fullName} (${profile.skills.length} skills).`
        );

        emitStage(
          "assessing_eligibility",
          "started",
          useLiveGemini
            ? "Assessing eligibility with Gemini API..."
            : "[Demo Simulation] Comparing extracted criteria against demo profile..."
        );

        const eligibilityResult = useLiveGemini
          ? await assessEligibilityWithGemini(extraction, profile, signal)
          : (await sleepWithAbort(300, signal), simulateDemoEligibility(extraction, profile));

        emitStage(
          "assessing_eligibility",
          "completed",
          `Eligibility status: ${eligibilityResult.status.replace(/_/g, " ")}.`
        );

        emitStage(
          "creating_action_plan",
          "started",
          useLiveGemini
            ? "Creating personalized action plan with Gemini API..."
            : "[Demo Simulation] Building prioritized application checklist..."
        );

        const generatedTasks = useLiveGemini
          ? await generateActionPlanWithGemini(extraction, eligibilityResult, profile, signal)
          : (await sleepWithAbort(250, signal),
            simulateDemoActionPlan(extraction, eligibilityResult));

        emitStage(
          "creating_action_plan",
          "completed",
          `Generated ${generatedTasks.length} action plan items.`
        );

        emitStage("saving_results", "started", "Saving results to isolated browser demo workspace...");
        await sleepWithAbort(150, signal);

        const now = new Date().toISOString();
        const oppId = `demo-opp-${Date.now()}`;
        const verId = `demo-ver-${Date.now()}`;

        const version: NoticeVersionRecord = {
          id: verId,
          opportunityId: oppId,
          versionNumber: 1,
          sourceType: parsedInput.sourceType,
          sourceFilename: parsedInput.sourceFilename,
          rawText: parsedInput.rawText,
          pageCount: parsedInput.pageCount,
          extractedData: extraction,
          diffFromPrevious: null,
          analysisProvider: useLiveGemini ? "gemini" : "demo_simulation",
          createdAt: now,
        };

        const eligibility: EligibilityRecord = {
          id: `demo-elig-${Date.now()}`,
          opportunityId: oppId,
          noticeVersionId: verId,
          createdAt: now,
          ...eligibilityResult,
        };

        const tasks: ApplicationTaskRecord[] = generatedTasks.map((t, idx) => ({
          id: `demo-task-${Date.now()}-${idx}`,
          opportunityId: oppId,
          title: t.title,
          description: t.description,
          category: t.category,
          priority: t.priority,
          dueDate: t.dueDate,
          status: "pending",
          completedAt: null,
          evidenceReference: t.evidenceReference,
          sortOrder: idx + 1,
          createdAt: now,
        }));

        const opportunity: OpportunityRecord = {
          id: oppId,
          title: extraction.opportunityName,
          organization: extraction.organization,
          opportunityType: extraction.opportunityType,
          trackerStatus: "Reviewing",
          deadline: extraction.deadline,
          deadlineText: extraction.deadlineText,
          officialUrl: extraction.officialUrl,
          latestVersionNumber: 1,
          extractedSummary: extraction,
          submissionConfirmedAt: null,
          notes: useLiveGemini
            ? "Analysed in Demo Mode via Gemini API (not saved to Supabase)."
            : "Analysed via Simulated Demo Mode (not saved to Supabase).",
          createdAt: now,
          updatedAt: now,
          latestEligibility: eligibility,
          tasks,
          versions: [version],
        };

        emitStage("saving_results", "completed", "Saved to isolated demo session.");
        emit({
          type: "complete",
          message: useLiveGemini
            ? "Demo analysis complete (Gemini API)."
            : "Demo simulation complete (Offline Demo Mode).",
          data: {
            opportunity,
            analysisProvider: version.analysisProvider,
          },
        });
      } catch (err) {
        if (err instanceof AgentAbortedError || signal.aborted) {
          emit({
            type: "aborted",
            message: "Demo workflow stopped by user.",
          });
        } else {
          emit({
            type: "error",
            message: err instanceof Error ? err.message : "Demo analysis failed.",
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
