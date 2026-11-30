import { NextResponse } from "next/server";
import {
  AgentAbortedError,
  assessEligibilityWithGemini,
  compareNoticesWithGemini,
  extractNoticeWithGemini,
} from "@/lib/ai/gemini";
import { DEMO_PROFILE } from "@/lib/demo/sample-data";
import {
  simulateDemoComparison,
  simulateDemoEligibility,
  simulateDemoExtraction,
} from "@/lib/demo/simulator";
import { isGeminiConfigured } from "@/lib/env";
import type { ExtractedNotice } from "@/lib/schemas/notice";
import { formatSseEvent, parseNoticeInputFromFormData } from "@/lib/sse";
import type {
  AgentWorkflowStage,
  EligibilityRecord,
  LiveAgentEvent,
  NoticeVersionRecord,
  UserProfile,
} from "@/types/notice2action";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const previousExtractionRaw = formData.get("previousExtraction");
  const previousRawText = formData.get("previousRawText");
  const previousVersionNumber = Number(formData.get("previousVersionNumber") || "1");
  const opportunityId = String(formData.get("opportunityId") || "demo-opp");

  if (typeof previousExtractionRaw !== "string" || typeof previousRawText !== "string") {
    return NextResponse.json(
      { error: "Missing baseline version payload for demo comparison." },
      { status: 400 }
    );
  }

  let oldExtraction: ExtractedNotice;
  try {
    oldExtraction = JSON.parse(previousExtractionRaw) as ExtractedNotice;
  } catch {
    return NextResponse.json({ error: "Invalid baseline extraction JSON." }, { status: 400 });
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
          // ignore
        }
      };

      const emitStage = (
        stage: AgentWorkflowStage,
        status: "started" | "completed" | "failed" | "aborted",
        message: string
      ) => emit({ type: "stage", stage, status, message });

      try {
        emitStage("reading_notice", "started", "Parsing revised notice input...");
        const parsedNew = await parseNoticeInputFromFormData(formData);
        if (signal.aborted) throw new AgentAbortedError();
        emitStage("reading_notice", "completed", "Revised notice parsed successfully.");

        emitStage(
          "extracting_requirements",
          "started",
          useLiveGemini
            ? "Extracting revised requirements with Gemini API..."
            : "[Demo Simulation] Parsing revised requirements..."
        );
        const newExtraction = useLiveGemini
          ? await extractNoticeWithGemini(parsedNew.rawText, signal)
          : simulateDemoExtraction(parsedNew.rawText);
        emitStage("extracting_requirements", "completed", "Revised fields extracted.");

        emitStage(
          "comparing_versions",
          "started",
          `Comparing v${previousVersionNumber} against revised notice...`
        );
        const diff = useLiveGemini
          ? await compareNoticesWithGemini(
              oldExtraction,
              previousRawText,
              newExtraction,
              parsedNew.rawText,
              signal
            )
          : simulateDemoComparison(oldExtraction, newExtraction);
        emitStage(
          "comparing_versions",
          "completed",
          diff.hasMaterialChanges ? "Material revisions identified." : "No material changes detected."
        );

        emitStage("assessing_eligibility", "started", "Re-evaluating eligibility against demo profile...");
        const newEligibilityResult = useLiveGemini
          ? await assessEligibilityWithGemini(newExtraction, profile, signal)
          : simulateDemoEligibility(newExtraction, profile);
        emitStage("assessing_eligibility", "completed", `Eligibility: ${newEligibilityResult.status}.`);

        const now = new Date().toISOString();
        const nextVersionNumber = previousVersionNumber + 1;
        const versionId = `demo-ver-${Date.now()}`;

        const version: NoticeVersionRecord = {
          id: versionId,
          opportunityId,
          versionNumber: nextVersionNumber,
          sourceType: parsedNew.sourceType,
          sourceFilename: parsedNew.sourceFilename,
          rawText: parsedNew.rawText,
          pageCount: parsedNew.pageCount,
          extractedData: newExtraction,
          diffFromPrevious: diff,
          analysisProvider: useLiveGemini ? "gemini" : "demo_simulation",
          createdAt: now,
        };

        const eligibility: EligibilityRecord = {
          id: `demo-elig-${Date.now()}`,
          opportunityId,
          noticeVersionId: versionId,
          createdAt: now,
          ...newEligibilityResult,
        };

        emitStage("saving_results", "completed", `Saved v${nextVersionNumber} to isolated demo session.`);
        emit({
          type: "complete",
          message: "Notice comparison complete.",
          data: { version, diff, eligibility, extraction: newExtraction },
        });
      } catch (err) {
        if (err instanceof AgentAbortedError || signal.aborted) {
          emit({ type: "aborted", message: "Demo comparison stopped by user." });
        } else {
          emit({
            type: "error",
            message: err instanceof Error ? err.message : "Comparison failed.",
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
