import { z } from "zod";

export const OPPORTUNITY_TYPES = [
  "scholarship",
  "internship",
  "fellowship",
  "competition",
  "grant",
  "other",
] as const;

export const TRACKER_STATUSES = [
  "Saved",
  "Reviewing",
  "Preparing",
  "Ready to Apply",
  "Submitted",
  "Rejected",
  "Accepted",
] as const;

export const ELIGIBILITY_STATUSES = [
  "eligible",
  "possibly_eligible",
  "not_eligible",
  "insufficient_information",
] as const;

export const GRADE_SCALES = ["cgpa_10", "cgpa_4", "percentage", "other"] as const;

export const ProfileInputSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters").max(120),
  educationLevel: z.string().trim().min(2, "Education level is required").max(80),
  college: z.string().trim().min(2, "College or university is required").max(160),
  courseBranch: z.string().trim().min(2, "Course or branch is required").max(120),
  graduationYear: z
    .number()
    .int()
    .min(1950, "Enter a valid graduation year")
    .max(2045, "Enter a valid graduation year")
    .nullable(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30),
  cgpaOrPercentage: z.string().trim().max(40).nullable().optional(),
  gradeScale: z.enum(GRADE_SCALES).nullable().optional(),
  preferredOpportunities: z.array(z.enum(OPPORTUNITY_TYPES)).max(6),
  location: z.string().trim().min(2, "Location is required").max(120),
});

export type ProfileInput = z.infer<typeof ProfileInputSchema>;

export const EvidenceCriterionSchema = z.object({
  criterion: z.string().min(1),
  category: z.enum(["education", "academic", "skills", "location", "age_or_year", "other"]),
  isMandatory: z.boolean(),
  evidenceSnippet: z.string().min(1),
  pageReference: z.string().nullable(),
});

export const RequiredDocumentSchema = z.object({
  name: z.string().min(1),
  description: z.string(),
  isMandatory: z.boolean(),
  evidenceSnippet: z.string().min(1),
  pageReference: z.string().nullable(),
});

export const ApplicationStepSchema = z.object({
  stepNumber: z.number().int().min(1),
  instruction: z.string().min(1),
  evidenceSnippet: z.string().min(1),
  pageReference: z.string().nullable(),
});

export const ImportantConditionSchema = z.object({
  condition: z.string().min(1),
  severity: z.enum(["critical", "important", "info"]),
  evidenceSnippet: z.string().min(1),
  pageReference: z.string().nullable(),
});

export const MissingInfoItemSchema = z.object({
  field: z.string().min(1),
  reason: z.string().min(1),
});

export const ExtractedNoticeSchema = z.object({
  opportunityName: z.string().min(1),
  organization: z.string().min(1),
  opportunityType: z.enum(OPPORTUNITY_TYPES),
  summary: z.string().min(1),
  deadline: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  deadlineText: z.string().nullable(),
  officialUrl: z.string().url().nullable().or(z.literal(null)),
  eligibilityCriteria: z.array(EvidenceCriterionSchema),
  requiredDocuments: z.array(RequiredDocumentSchema),
  applicationProcess: z.array(ApplicationStepSchema),
  importantConditions: z.array(ImportantConditionSchema),
  missingOrUncertainInfo: z.array(MissingInfoItemSchema),
});

export type ExtractedNotice = z.infer<typeof ExtractedNoticeSchema>;

export const SatisfiedRequirementSchema = z.object({
  criterion: z.string().min(1),
  profileMatch: z.string().min(1),
  evidenceSnippet: z.string().min(1),
});

export const UnsatisfiedRequirementSchema = z.object({
  criterion: z.string().min(1),
  profileValue: z.string().min(1),
  reason: z.string().min(1),
  evidenceSnippet: z.string().min(1),
});

export const AssessmentMissingInfoSchema = z.object({
  item: z.string().min(1),
  source: z.enum(["profile", "notice"]),
  impact: z.string().min(1),
});

export const EligibilityAssessmentSchema = z.object({
  status: z.enum(ELIGIBILITY_STATUSES),
  confidenceNote: z.string().min(1),
  satisfiedRequirements: z.array(SatisfiedRequirementSchema),
  unsatisfiedRequirements: z.array(UnsatisfiedRequirementSchema),
  missingInformation: z.array(AssessmentMissingInfoSchema),
  reasoning: z.string().min(1),
});

export type EligibilityAssessmentResult = z.infer<typeof EligibilityAssessmentSchema>;

export const GeneratedTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string(),
  category: z.enum(["document", "form", "step", "verification"]),
  priority: z.enum(["high", "medium", "low"]),
  dueDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable(),
  evidenceReference: z.string().nullable(),
});

export const ActionPlanOutputSchema = z.object({
  tasks: z.array(GeneratedTaskSchema).min(1).max(25),
});

export type GeneratedTask = z.infer<typeof GeneratedTaskSchema>;

export const CombinedNoticeAnalysisSchema = z.object({
  extraction: ExtractedNoticeSchema,
  eligibility: EligibilityAssessmentSchema,
  actionPlan: ActionPlanOutputSchema,
});

export type CombinedNoticeAnalysis = z.infer<typeof CombinedNoticeAnalysisSchema>;

export const ChangeItemSchema = z.object({
  changeType: z.enum(["added", "removed", "modified"]),
  oldValue: z.string().nullable(),
  newValue: z.string().nullable(),
  whyItMatters: z.string().min(1),
  evidenceSnippet: z.string().min(1),
});

export const NoticeChangeDiffSchema = z.object({
  hasMaterialChanges: z.boolean(),
  summary: z.string().min(1),
  deadlineChanges: z.array(ChangeItemSchema),
  eligibilityChanges: z.array(ChangeItemSchema),
  documentChanges: z.array(ChangeItemSchema),
  instructionChanges: z.array(ChangeItemSchema),
  otherChanges: z.array(
    z.object({
      area: z.string().min(1),
      changeType: z.enum(["added", "removed", "modified"]),
      oldValue: z.string().nullable(),
      newValue: z.string().nullable(),
      whyItMatters: z.string().min(1),
    })
  ),
  recommendedActions: z.array(z.string()),
});

export type NoticeChangeDiff = z.infer<typeof NoticeChangeDiffSchema>;
