import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { getGeminiModel, isGeminiConfigured } from "@/lib/env";
import {
  ActionPlanOutputSchema,
  EligibilityAssessmentSchema,
  ExtractedNoticeSchema,
  NoticeChangeDiffSchema,
  type EligibilityAssessmentResult,
  type ExtractedNotice,
  type GeneratedTask,
  type NoticeChangeDiff,
} from "@/lib/schemas/notice";
import type { UserProfile } from "@/types/notice2action";

export class AgentAbortedError extends Error {
  constructor(message = "Agent workflow was paused or stopped by the user.") {
    super(message);
    this.name = "AgentAbortedError";
  }
}

export class GeminiValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiValidationError";
  }
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new AgentAbortedError();
  }
}

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

async function runGeminiJsonPrompt<T>(
  systemInstruction: string,
  userPrompt: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal
): Promise<T> {
  throwIfAborted(signal);

  if (!isGeminiConfigured()) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Add a valid key to .env.local or use Demo Mode."
    );
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const model = getGeminiModel();

  const abortPromise = new Promise<never>((_, reject) => {
    if (!signal) return;
    if (signal.aborted) {
      reject(new AgentAbortedError());
      return;
    }
    signal.addEventListener("abort", () => reject(new AgentAbortedError()), { once: true });
  });

  const apiCallPromise = ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  const response = await (signal
    ? Promise.race([apiCallPromise, abortPromise])
    : apiCallPromise);

  throwIfAborted(signal);

  const rawText = response.text;
  if (!rawText) {
    throw new GeminiValidationError("Gemini returned an empty response.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonCodeFences(rawText));
  } catch (err) {
    throw new GeminiValidationError(
      `Gemini returned malformed JSON: ${err instanceof Error ? err.message : "parse error"}`
    );
  }

  const validated = schema.safeParse(parsed);
  if (!validated.success) {
    const issueSummary = validated.error.issues
      .slice(0, 4)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    throw new GeminiValidationError(
      `AI response failed structured schema validation (${issueSummary}).`
    );
  }

  return validated.data;
}

export async function extractNoticeWithGemini(
  noticeText: string,
  signal?: AbortSignal
): Promise<ExtractedNotice> {
  const systemInstruction = `You are NOTICE2ACTION's precision extraction engine.
Your job is to extract structured opportunity facts from official notices (scholarships, internships, fellowships, competitions, grants).

STRICT GROUNDING RULES:
1. NEVER invent, guess, or extrapolate deadlines, official URLs, organizations, or eligibility rules.
2. If a deadline is not clearly stated, set "deadline" to null and explain in "missingOrUncertainInfo". If a deadline is stated as a date, normalize "deadline" to YYYY-MM-DD and preserve the exact wording in "deadlineText".
3. Set "officialUrl" ONLY if an explicit http:// or https:// URL appears in the notice; otherwise set it to null.
4. For every eligibility criterion, required document, application step, and important condition, include a verbatim "evidenceSnippet" copied from the notice and a "pageReference" (e.g. "Page 1" if [Page N] markers are present, otherwise null).
5. Explicitly list ambiguities, missing dates, missing portal links, or vague requirements in "missingOrUncertainInfo".
6. Output ONLY valid JSON matching the exact schema requested.`;

  const userPrompt = `Extract structured data from the following notice text and return JSON matching this exact shape:
{
  "opportunityName": string,
  "organization": string,
  "opportunityType": "scholarship" | "internship" | "fellowship" | "competition" | "grant" | "other",
  "summary": string (2-3 concise sentences summarizing the opportunity),
  "deadline": "YYYY-MM-DD" | null,
  "deadlineText": string | null,
  "officialUrl": string | null,
  "eligibilityCriteria": [
    {
      "criterion": string,
      "category": "education" | "academic" | "skills" | "location" | "age_or_year" | "other",
      "isMandatory": boolean,
      "evidenceSnippet": string,
      "pageReference": string | null
    }
  ],
  "requiredDocuments": [
    {
      "name": string,
      "description": string,
      "isMandatory": boolean,
      "evidenceSnippet": string,
      "pageReference": string | null
    }
  ],
  "applicationProcess": [
    {
      "stepNumber": number,
      "instruction": string,
      "evidenceSnippet": string,
      "pageReference": string | null
    }
  ],
  "importantConditions": [
    {
      "condition": string,
      "severity": "critical" | "important" | "info",
      "evidenceSnippet": string,
      "pageReference": string | null
    }
  ],
  "missingOrUncertainInfo": [
    {
      "field": string,
      "reason": string
    }
  ]
}

NOTICE TEXT:
"""
${noticeText.slice(0, 35000)}
"""`;

  return runGeminiJsonPrompt(systemInstruction, userPrompt, ExtractedNoticeSchema, signal);
}

export function serializeProfileForPrompt(profile: UserProfile): string {
  return JSON.stringify(
    {
      fullName: profile.fullName || "NOT PROVIDED",
      educationLevel: profile.educationLevel || "NOT PROVIDED",
      college: profile.college || "NOT PROVIDED",
      courseBranch: profile.courseBranch || "NOT PROVIDED",
      graduationYear: profile.graduationYear ?? "NOT PROVIDED",
      skills: profile.skills.length > 0 ? profile.skills : ["NOT PROVIDED"],
      cgpaOrPercentage: profile.cgpaOrPercentage || "NOT PROVIDED",
      gradeScale: profile.gradeScale || "NOT PROVIDED",
      preferredOpportunities:
        profile.preferredOpportunities.length > 0
          ? profile.preferredOpportunities
          : ["NOT PROVIDED"],
      location: profile.location || "NOT PROVIDED",
    },
    null,
    2
  );
}

export async function assessEligibilityWithGemini(
  extraction: ExtractedNotice,
  profile: UserProfile,
  signal?: AbortSignal
): Promise<EligibilityAssessmentResult> {
  const systemInstruction = `You are NOTICE2ACTION's rigorous eligibility assessment engine.
Compare the extracted notice requirements strictly against the user's saved profile.

STRICT HONESTY & SAFETY RULES:
1. NEVER fabricate or assume profile details marked "NOT PROVIDED".
2. NEVER mark "eligible" when any mandatory criterion cannot be verified or has missing info — use "possibly_eligible" or "insufficient_information".
3. Use "not_eligible" only when a clear mandatory criterion is definitively contradicted by the user's profile (e.g., wrong graduation year or academic threshold not met).
4. Explain every satisfied requirement, every unsatisfied requirement, and every piece of missing information (identifying whether it is missing from the "profile" or the "notice").
5. Provide a clear, transparent "reasoning" paragraph explaining how the decision was reached.
6. Output ONLY valid JSON matching the exact schema requested.`;

  const userPrompt = `Assess eligibility for this user profile against the extracted notice. Return JSON matching this exact shape:
{
  "status": "eligible" | "possibly_eligible" | "not_eligible" | "insufficient_information",
  "confidenceNote": string (short 1-sentence epistemic caveat),
  "satisfiedRequirements": [
    { "criterion": string, "profileMatch": string, "evidenceSnippet": string }
  ],
  "unsatisfiedRequirements": [
    { "criterion": string, "profileValue": string, "reason": string, "evidenceSnippet": string }
  ],
  "missingInformation": [
    { "item": string, "source": "profile" | "notice", "impact": string }
  ],
  "reasoning": string
}

USER PROFILE:
${serializeProfileForPrompt(profile)}

EXTRACTED NOTICE:
${JSON.stringify(extraction, null, 2)}`;

  return runGeminiJsonPrompt(
    systemInstruction,
    userPrompt,
    EligibilityAssessmentSchema,
    signal
  );
}

export async function generateActionPlanWithGemini(
  extraction: ExtractedNotice,
  eligibility: EligibilityAssessmentResult,
  profile: UserProfile,
  signal?: AbortSignal
): Promise<GeneratedTask[]> {
  const systemInstruction = `You are NOTICE2ACTION's personalized application planner.
Create a concrete, ordered, actionable checklist for the applicant based on the extracted notice, eligibility assessment, and user profile.

RULES:
1. Include tasks for:
   - Missing profile or notice clarifications ("verification") if any exist
   - Required documents to collect ("document")
   - Forms or registrations to complete ("form")
   - Submission & review steps to follow ("step")
2. NEVER invent a dueDate if the notice has no deadline. If the notice has a deadline (YYYY-MM-DD), assign realistic earlier dueDate milestones (YYYY-MM-DD) for prep tasks and the final deadline for submission review.
3. Explicitly note that final submission is a manual user step (the agent never auto-submits).
4. Output ONLY valid JSON matching the exact schema requested.`;

  const userPrompt = `Generate a personalized action plan checklist. Return JSON matching this exact shape:
{
  "tasks": [
    {
      "title": string,
      "description": string,
      "category": "document" | "form" | "step" | "verification",
      "priority": "high" | "medium" | "low",
      "dueDate": "YYYY-MM-DD" | null,
      "evidenceReference": string | null
    }
  ]
}

OPPORTUNITY DEADLINE: ${extraction.deadline ?? "NOT SPECIFIED"}
USER PROFILE SUMMARY: ${serializeProfileForPrompt(profile)}
ELIGIBILITY STATUS: ${eligibility.status}
MISSING INFO: ${JSON.stringify(eligibility.missingInformation)}
REQUIRED DOCUMENTS: ${JSON.stringify(extraction.requiredDocuments)}
APPLICATION PROCESS: ${JSON.stringify(extraction.applicationProcess)}
IMPORTANT CONDITIONS: ${JSON.stringify(extraction.importantConditions)}`;

  const result = await runGeminiJsonPrompt(
    systemInstruction,
    userPrompt,
    ActionPlanOutputSchema,
    signal
  );
  return result.tasks;
}

export async function compareNoticesWithGemini(
  oldExtraction: ExtractedNotice,
  oldRawText: string,
  newExtraction: ExtractedNotice,
  newRawText: string,
  signal?: AbortSignal
): Promise<NoticeChangeDiff> {
  const systemInstruction = `You are NOTICE2ACTION's notice version comparison engine.
Compare an older version of an opportunity notice with a revised version.
Identify concrete, material changes in:
- Deadlines
- Eligibility criteria
- Required documents
- Application instructions
- Other conditions or URLs

Explain exactly what changed (oldValue vs newValue), cite evidence from the revised notice, and explain WHY each change matters to the applicant.
If nothing material changed, set "hasMaterialChanges" to false and explain clearly.
Output ONLY valid JSON matching the exact schema.`;

  const userPrompt = `Compare Version Old vs Version New and return JSON matching this exact shape:
{
  "hasMaterialChanges": boolean,
  "summary": string,
  "deadlineChanges": [{ "changeType": "added" | "removed" | "modified", "oldValue": string | null, "newValue": string | null, "whyItMatters": string, "evidenceSnippet": string }],
  "eligibilityChanges": [{ "changeType": "added" | "removed" | "modified", "oldValue": string | null, "newValue": string | null, "whyItMatters": string, "evidenceSnippet": string }],
  "documentChanges": [{ "changeType": "added" | "removed" | "modified", "oldValue": string | null, "newValue": string | null, "whyItMatters": string, "evidenceSnippet": string }],
  "instructionChanges": [{ "changeType": "added" | "removed" | "modified", "oldValue": string | null, "newValue": string | null, "whyItMatters": string, "evidenceSnippet": string }],
  "otherChanges": [{ "area": string, "changeType": "added" | "removed" | "modified", "oldValue": string | null, "newValue": string | null, "whyItMatters": string }],
  "recommendedActions": [string]
}

OLD EXTRACTED DATA:
${JSON.stringify(oldExtraction, null, 2)}

OLD RAW TEXT EXCERPT:
${oldRawText.slice(0, 8000)}

NEW EXTRACTED DATA:
${JSON.stringify(newExtraction, null, 2)}

NEW RAW TEXT EXCERPT:
${newRawText.slice(0, 8000)}`;

  return runGeminiJsonPrompt(systemInstruction, userPrompt, NoticeChangeDiffSchema, signal);
}
