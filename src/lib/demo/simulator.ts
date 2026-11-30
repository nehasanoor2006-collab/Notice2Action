import type {
  EligibilityAssessmentResult,
  ExtractedNotice,
  GeneratedTask,
  NoticeChangeDiff,
} from "@/lib/schemas/notice";
import type { OpportunityType, UserProfile } from "@/types/notice2action";

function detectPageReference(rawText: string, snippet: string): string | null {
  const idx = rawText.indexOf(snippet);
  if (idx === -1) return null;
  const prefix = rawText.slice(0, idx);
  const pageMatches = [...prefix.matchAll(/\[Page (\d+)\]/g)];
  if (pageMatches.length > 0) {
    return `Page ${pageMatches[pageMatches.length - 1][1]}`;
  }
  return null;
}

function parseDeadlineFromText(text: string): { iso: string | null; exact: string | null } {
  const extendedMatch = text.match(
    /extended(?:\s+from\s+[A-Z][a-z]+\s+\d{1,2},\s+\d{4})?\s+to\s+([A-Z][a-z]+\s+\d{1,2},\s+\d{4})/i
  );
  const monthRegex =
    /(?:deadline|extended\s+to|last\s+date|due\s+by|before|closes\s+on)[:\s-]*([A-Z][a-z]+\s+\d{1,2},\s+\d{4})/i;
  const fallbackMonthRegex =
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s+(\d{4})\b/i;

  const match = extendedMatch || text.match(monthRegex) || text.match(fallbackMonthRegex);
  if (match) {
    const rawDate = match[1] && match.length === 2 ? match[1] : match[0];
    const parsed = new Date(rawDate);
    if (!Number.isNaN(parsed.getTime())) {
      const yyyy = parsed.getFullYear();
      const mm = String(parsed.getMonth() + 1).padStart(2, "0");
      const dd = String(parsed.getDate()).padStart(2, "0");
      return { iso: `${yyyy}-${mm}-${dd}`, exact: rawDate };
    }
    return { iso: null, exact: rawDate };
  }

  const isoMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    return { iso: isoMatch[1], exact: isoMatch[1] };
  }

  return { iso: null, exact: null };
}

function inferType(text: string): OpportunityType {
  const lower = text.toLowerCase();
  if (lower.includes("scholarship") || lower.includes("tuition")) return "scholarship";
  if (lower.includes("fellowship")) return "fellowship";
  if (lower.includes("internship") || lower.includes("intern ")) return "internship";
  if (lower.includes("hackathon") || lower.includes("competition") || lower.includes("challenge"))
    return "competition";
  if (lower.includes("grant")) return "grant";
  return "other";
}

function extractLinesBySection(text: string, sectionKeywords: string[]): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\[Page \d+\]$/.test(l));

  const results: string[] = [];
  let capturing = false;

  for (const line of lines) {
    const lower = line.toLowerCase();
    const isHeader =
      sectionKeywords.some((kw) => lower.includes(kw)) && line.length < 75 && line.endsWith(":");

    if (isHeader) {
      capturing = true;
      continue;
    }

    if (
      capturing &&
      /^[A-Z][A-Za-z\s&/]+:$/.test(line) &&
      !sectionKeywords.some((kw) => lower.includes(kw))
    ) {
      capturing = false;
    }

    if (capturing && (/^[-*•\d.]/.test(line) || line.length > 12)) {
      results.push(line.replace(/^[-*•]\s*/, "").replace(/^\d+[.)]\s*/, ""));
    }
  }
  return results.slice(0, 8);
}

export function simulateDemoExtraction(rawText: string): ExtractedNotice {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^\[Page \d+\]$/.test(l));

  const titleCandidate =
    lines.find((l) => l.length > 5 && l.length < 110 && !l.toLowerCase().startsWith("issued by")) ||
    "Untitled Opportunity Notice";

  const orgLine = lines.find((l) => /issued by:|organization:|host:/i.test(l));
  const organization = orgLine
    ? orgLine.replace(/^(issued by|organization|host):\s*/i, "").trim()
    : "Organization not explicitly labelled";

  const urlMatch = rawText.match(/https?:\/\/[^\s)>\]]+/i);
  const officialUrl = urlMatch ? urlMatch[0].replace(/[.,;]+$/, "") : null;

  const { iso: deadline, exact: deadlineText } = parseDeadlineFromText(rawText);

  const rawCriteria = extractLinesBySection(rawText, ["eligibility", "requirements", "who can apply"]);
  const eligibilityCriteria = (
    rawCriteria.length > 0
      ? rawCriteria
      : lines.filter((l) => /gpa|cgpa|graduat|enrolled|student|experience|degree|year/i.test(l)).slice(0, 5)
  ).map((criterion) => {
    const lower = criterion.toLowerCase();
    const category: ExtractedNotice["eligibilityCriteria"][number]["category"] =
      lower.includes("gpa") || lower.includes("cgpa") || lower.includes("%")
        ? "academic"
        : lower.includes("b.tech") || lower.includes("undergraduate") || lower.includes("degree")
        ? "education"
        : lower.includes("python") || lower.includes("skill") || lower.includes("experience")
        ? "skills"
        : lower.includes("india") || lower.includes("singapore") || lower.includes("residing")
        ? "location"
        : lower.includes("202") || lower.includes("year")
        ? "age_or_year"
        : "other";

    return {
      criterion,
      category,
      isMandatory: !lower.includes("preferred") && !lower.includes("optional"),
      evidenceSnippet: criterion,
      pageReference: detectPageReference(rawText, criterion),
    };
  });

  const rawDocs = extractLinesBySection(rawText, ["required documents", "documents required", "documents"]);
  const requiredDocuments = (
    rawDocs.length > 0
      ? rawDocs
      : lines
          .filter((l) => /resume|cv|transcript|letter|statement|certificate|portfolio|deck/i.test(l))
          .slice(0, 5)
  ).map((doc) => ({
    name: doc.split("(")[0].trim().slice(0, 80),
    description: doc,
    isMandatory: !doc.toLowerCase().includes("optional"),
    evidenceSnippet: doc,
    pageReference: detectPageReference(rawText, doc),
  }));

  const rawSteps = extractLinesBySection(rawText, ["application process", "how to apply", "steps"]);
  const applicationProcess = (
    rawSteps.length > 0
      ? rawSteps
      : lines.filter((l) => /^step\s*\d+|submit|register|portal|interview/i.test(l)).slice(0, 5)
  ).map((instruction, idx) => ({
    stepNumber: idx + 1,
    instruction,
    evidenceSnippet: instruction,
    pageReference: detectPageReference(rawText, instruction),
  }));

  const importantConditions = lines
    .filter((l) => /note:|important:|stipend|incomplete|mandatory|finalist/i.test(l))
    .slice(0, 4)
    .map((cond) => ({
      condition: cond,
      severity: (/incomplete|mandatory|not be reviewed/i.test(cond) ? "critical" : "important") as
        | "critical"
        | "important",
      evidenceSnippet: cond,
      pageReference: detectPageReference(rawText, cond),
    }));

  const missingOrUncertainInfo: ExtractedNotice["missingOrUncertainInfo"] = [];
  if (!deadline) {
    missingOrUncertainInfo.push({
      field: "Application Deadline",
      reason: "No explicit calendar deadline date was detected in the notice text.",
    });
  }
  if (!officialUrl) {
    missingOrUncertainInfo.push({
      field: "Official Application URL",
      reason: "No https:// or http:// portal URL was found in the notice text.",
    });
  }
  if (eligibilityCriteria.length === 0) {
    missingOrUncertainInfo.push({
      field: "Eligibility Criteria",
      reason: "No structured eligibility bullet points were detected automatically.",
    });
  }

  return {
    opportunityName: titleCandidate,
    organization,
    opportunityType: inferType(rawText),
    summary: `[Simulated Demo Extraction] Parsed ${lines.length} non-empty lines from notice "${titleCandidate}". Review extracted evidence snippets below before acting.`,
    deadline,
    deadlineText,
    officialUrl,
    eligibilityCriteria,
    requiredDocuments,
    applicationProcess,
    importantConditions,
    missingOrUncertainInfo,
  };
}

export function simulateDemoEligibility(
  extraction: ExtractedNotice,
  profile: UserProfile
): EligibilityAssessmentResult {
  const satisfiedRequirements: EligibilityAssessmentResult["satisfiedRequirements"] = [];
  const unsatisfiedRequirements: EligibilityAssessmentResult["unsatisfiedRequirements"] = [];
  const missingInformation: EligibilityAssessmentResult["missingInformation"] = [];

  const profileCgpa = profile.cgpaOrPercentage ? parseFloat(profile.cgpaOrPercentage) : null;

  for (const item of extraction.eligibilityCriteria) {
    const lower = item.criterion.toLowerCase();

    if (lower.includes("cgpa") || lower.includes("gpa")) {
      const gpaMatch = item.criterion.match(/(\d+(?:\.\d+)?)\s*\/\s*10|(\d+(?:\.\d+)?)\s*(?:cgpa|gpa)/i);
      const threshold = gpaMatch ? parseFloat(gpaMatch[1] || gpaMatch[2]) : null;
      if (profileCgpa === null || Number.isNaN(profileCgpa)) {
        missingInformation.push({
          item: `Academic grade required (${item.criterion})`,
          source: "profile",
          impact: "Cannot verify GPA requirement without a saved CGPA/percentage.",
        });
      } else if (threshold !== null && profileCgpa < threshold) {
        unsatisfiedRequirements.push({
          criterion: item.criterion,
          profileValue: `${profileCgpa}`,
          reason: `Saved score (${profileCgpa}) is below the required threshold (${threshold}).`,
          evidenceSnippet: item.evidenceSnippet,
        });
      } else {
        satisfiedRequirements.push({
          criterion: item.criterion,
          profileMatch: `Saved academic score: ${profileCgpa}`,
          evidenceSnippet: item.evidenceSnippet,
        });
      }
      continue;
    }

    if (lower.includes("undergraduate") || lower.includes("b.tech") || lower.includes("b.e")) {
      if (!profile.educationLevel) {
        missingInformation.push({
          item: "Education level",
          source: "profile",
          impact: "Required to confirm undergraduate enrollment.",
        });
      } else if (/undergraduate|b\.tech|b\.e|b\.sc/i.test(profile.educationLevel)) {
        satisfiedRequirements.push({
          criterion: item.criterion,
          profileMatch: `${profile.educationLevel} (${profile.courseBranch || "Course saved"})`,
          evidenceSnippet: item.evidenceSnippet,
        });
      } else {
        unsatisfiedRequirements.push({
          criterion: item.criterion,
          profileValue: profile.educationLevel,
          reason: "Profile education level does not match undergraduate requirement.",
          evidenceSnippet: item.evidenceSnippet,
        });
      }
      continue;
    }

    if (/202\d/.test(lower)) {
      const years = [...lower.matchAll(/\b(202\d)\b/g)].map((m) => Number(m[1]));
      if (!profile.graduationYear) {
        missingInformation.push({
          item: "Graduation year",
          source: "profile",
          impact: "Required to verify cohort graduation year.",
        });
      } else if (years.includes(profile.graduationYear)) {
        satisfiedRequirements.push({
          criterion: item.criterion,
          profileMatch: `Graduation year: ${profile.graduationYear}`,
          evidenceSnippet: item.evidenceSnippet,
        });
      } else {
        unsatisfiedRequirements.push({
          criterion: item.criterion,
          profileValue: String(profile.graduationYear),
          reason: `Graduating year ${profile.graduationYear} does not match (${years.join(", ")}).`,
          evidenceSnippet: item.evidenceSnippet,
        });
      }
      continue;
    }

    if (item.category === "skills") {
      const matchedSkills = profile.skills.filter((s) => lower.includes(s.toLowerCase()));
      if (matchedSkills.length > 0) {
        satisfiedRequirements.push({
          criterion: item.criterion,
          profileMatch: `Matched skills: ${matchedSkills.join(", ")}`,
          evidenceSnippet: item.evidenceSnippet,
        });
      } else {
        missingInformation.push({
          item: `Skill verification (${item.criterion})`,
          source: "profile",
          impact: "Verify whether you hold the requested technical skills.",
        });
      }
      continue;
    }

    if (item.category === "location") {
      if (
        profile.location &&
        (lower.includes("india") && profile.location.toLowerCase().includes("india"))
      ) {
        satisfiedRequirements.push({
          criterion: item.criterion,
          profileMatch: `Location: ${profile.location}`,
          evidenceSnippet: item.evidenceSnippet,
        });
      } else {
        missingInformation.push({
          item: item.criterion,
          source: "profile",
          impact: "Location/residency eligibility should be verified.",
        });
      }
      continue;
    }

    missingInformation.push({
      item: item.criterion,
      source: "profile",
      impact: "Requires manual confirmation against personal records.",
    });
  }

  for (const gap of extraction.missingOrUncertainInfo) {
    missingInformation.push({
      item: gap.field,
      source: "notice",
      impact: gap.reason,
    });
  }

  let status: EligibilityAssessmentResult["status"] = "insufficient_information";
  if (unsatisfiedRequirements.length > 0) {
    status = "not_eligible";
  } else if (extraction.eligibilityCriteria.length === 0) {
    status = "insufficient_information";
  } else if (missingInformation.filter((m) => m.source === "profile").length === 0) {
    status = "eligible";
  } else if (satisfiedRequirements.length > 0) {
    status = "possibly_eligible";
  }

  return {
    status,
    confidenceNote:
      "Simulated rule-based demo comparison (configure GEMINI_API_KEY for full semantic AI assessment).",
    satisfiedRequirements,
    unsatisfiedRequirements,
    missingInformation,
    reasoning: `Demo simulator matched ${satisfiedRequirements.length} criteria, found ${unsatisfiedRequirements.length} mismatches, and flagged ${missingInformation.length} items needing verification.`,
  };
}

function offsetDate(isoDeadline: string | null, daysBefore: number): string | null {
  if (!isoDeadline) return null;
  const d = new Date(`${isoDeadline}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() - daysBefore);
  return d.toISOString().slice(0, 10);
}

export function simulateDemoActionPlan(
  extraction: ExtractedNotice,
  eligibility: EligibilityAssessmentResult
): GeneratedTask[] {
  const tasks: GeneratedTask[] = [];

  for (const gap of eligibility.missingInformation.slice(0, 3)) {
    tasks.push({
      title: `Verify requirement: ${gap.item}`,
      description: gap.impact,
      category: "verification",
      priority: "high",
      dueDate: offsetDate(extraction.deadline, 7),
      evidenceReference: `Missing (${gap.source})`,
    });
  }

  for (const doc of extraction.requiredDocuments) {
    tasks.push({
      title: `Prepare document: ${doc.name}`,
      description: doc.description,
      category: "document",
      priority: doc.isMandatory ? "high" : "medium",
      dueDate: offsetDate(extraction.deadline, 5),
      evidenceReference: doc.pageReference ? `${doc.pageReference}: ${doc.evidenceSnippet}` : doc.evidenceSnippet,
    });
  }

  for (const step of extraction.applicationProcess) {
    tasks.push({
      title: `Step ${step.stepNumber}: ${step.instruction.slice(0, 70)}`,
      description: step.instruction,
      category: step.instruction.toLowerCase().includes("form") ? "form" : "step",
      priority: "high",
      dueDate: offsetDate(extraction.deadline, 1),
      evidenceReference: step.pageReference ? `${step.pageReference}: ${step.evidenceSnippet}` : step.evidenceSnippet,
    });
  }

  tasks.push({
    title: "Final human review & manual submission on official portal",
    description:
      "Confirm all documents, verify eligibility one last time, and submit personally. NOTICE2ACTION never submits forms automatically.",
    category: "step",
    priority: "high",
    dueDate: extraction.deadline,
    evidenceReference: extraction.officialUrl || "Official portal",
  });

  return tasks.slice(0, 15);
}

export function simulateDemoComparison(
  oldExtraction: ExtractedNotice,
  newExtraction: ExtractedNotice
): NoticeChangeDiff {
  const deadlineChanges: NoticeChangeDiff["deadlineChanges"] = [];
  const eligibilityChanges: NoticeChangeDiff["eligibilityChanges"] = [];
  const documentChanges: NoticeChangeDiff["documentChanges"] = [];
  const instructionChanges: NoticeChangeDiff["instructionChanges"] = [];
  const recommendedActions: string[] = [];

  if (oldExtraction.deadline !== newExtraction.deadline) {
    deadlineChanges.push({
      changeType: oldExtraction.deadline ? "modified" : "added",
      oldValue: oldExtraction.deadlineText || oldExtraction.deadline || "None",
      newValue: newExtraction.deadlineText || newExtraction.deadline || "None",
      whyItMatters: "Your preparation timeline and checklist due dates shift with the revised deadline.",
      evidenceSnippet: newExtraction.deadlineText || newExtraction.deadline || "Deadline updated",
    });
    recommendedActions.push("Update application calendar and checklist due dates to match the revised deadline.");
  }

  const oldCrit = new Set(oldExtraction.eligibilityCriteria.map((c) => c.criterion.toLowerCase()));
  const newCrit = new Set(newExtraction.eligibilityCriteria.map((c) => c.criterion.toLowerCase()));
  for (const c of newExtraction.eligibilityCriteria) {
    if (!oldCrit.has(c.criterion.toLowerCase())) {
      eligibilityChanges.push({
        changeType: "modified",
        oldValue: "Previous eligibility wording",
        newValue: c.criterion,
        whyItMatters: "Eligibility thresholds changed — re-run your profile assessment before investing time.",
        evidenceSnippet: c.evidenceSnippet,
      });
    }
  }
  if (eligibilityChanges.length > 0) {
    recommendedActions.push("Review updated eligibility criteria against your saved profile.");
  }

  const oldDocs = new Set(oldExtraction.requiredDocuments.map((d) => d.name.toLowerCase()));
  const newDocs = new Set(newExtraction.requiredDocuments.map((d) => d.name.toLowerCase()));
  for (const d of newExtraction.requiredDocuments) {
    if (!oldDocs.has(d.name.toLowerCase())) {
      documentChanges.push({
        changeType: "added",
        oldValue: null,
        newValue: d.name,
        whyItMatters: "Missing a newly added document can cause automatic disqualification.",
        evidenceSnippet: d.evidenceSnippet,
      });
    }
  }
  if (documentChanges.length > 0) {
    recommendedActions.push("Add newly required documents to your Action Plan checklist.");
  }

  const oldSteps = new Set(oldExtraction.applicationProcess.map((s) => s.instruction.toLowerCase()));
  for (const s of newExtraction.applicationProcess) {
    if (!oldSteps.has(s.instruction.toLowerCase())) {
      instructionChanges.push({
        changeType: "modified",
        oldValue: "Earlier process steps",
        newValue: s.instruction,
        whyItMatters: "Submission workflow or assessment steps changed in the revised notice.",
        evidenceSnippet: s.evidenceSnippet,
      });
    }
  }

  // Keep clean detection when nothing changed
  const hasMaterialChanges =
    deadlineChanges.length > 0 ||
    eligibilityChanges.length > 0 ||
    documentChanges.length > 0 ||
    instructionChanges.length > 0 ||
    oldCrit.size !== newCrit.size ||
    oldDocs.size !== newDocs.size;

  return {
    hasMaterialChanges,
    summary: hasMaterialChanges
      ? "[Demo Simulation] Detected material revisions across the updated notice compared to the earlier version."
      : "[Demo Simulation] No material differences detected between the two notice versions.",
    deadlineChanges,
    eligibilityChanges,
    documentChanges,
    instructionChanges,
    otherChanges: [],
    recommendedActions,
  };
}
