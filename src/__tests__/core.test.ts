import { describe, expect, it } from "vitest";
import { DEMO_PROFILE, SAMPLE_NOTICE_TEXT_FOR_UPLOAD, SAMPLE_REVISED_NOTICE_TEXT } from "@/lib/demo/sample-data";
import {
  simulateDemoActionPlan,
  simulateDemoComparison,
  simulateDemoEligibility,
  simulateDemoExtraction,
} from "@/lib/demo/simulator";
import { extractTextFromPdfBuffer } from "@/lib/pdf/extract";
import {
  EligibilityAssessmentSchema,
  ExtractedNoticeSchema,
  NoticeChangeDiffSchema,
  ProfileInputSchema,
} from "@/lib/schemas/notice";

/**
 * Generates a minimal valid single-page PDF containing readable text objects
 * so extractTextFromPdfBuffer can be tested end-to-end without external fixtures.
 */
function buildMinimalPdfBuffer(textLine: string): Uint8Array {
  const escaped = textLine.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const streamContent = `BT /F1 12 Tf 72 720 Td (${escaped}) Tj ET`;
  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new TextEncoder().encode(pdf);
}

describe("PDF Text Extraction", () => {
  it("extracts text and page metadata from a valid PDF buffer", async () => {
    const pdfBytes = buildMinimalPdfBuffer(
      "Meridian Scholarship 2027 Deadline December 22 2026 Apply online"
    );
    const result = await extractTextFromPdfBuffer(pdfBytes);
    expect(result.pageCount).toBe(1);
    expect(result.text).toContain("[Page 1]");
    expect(result.text).toContain("Meridian Scholarship 2027");
    expect(result.characterCount).toBeGreaterThan(30);
  });

  it("rejects non-PDF files cleanly", async () => {
    const invalid = new TextEncoder().encode("NOT A PDF FILE");
    await expect(extractTextFromPdfBuffer(invalid)).rejects.toThrow(/Invalid PDF file format/i);
  });

  it("rejects empty buffers cleanly", async () => {
    await expect(extractTextFromPdfBuffer(new Uint8Array(0))).rejects.toThrow(/empty/i);
  });
});

describe("Structured Zod Validation & Demo Pipeline", () => {
  it("validates profile inputs strictly", () => {
    const valid = ProfileInputSchema.safeParse({
      fullName: "Aarav Sharma",
      educationLevel: "Undergraduate (B.Tech)",
      college: "NIT Karnataka",
      courseBranch: "Computer Science",
      graduationYear: 2027,
      skills: ["Python", "TypeScript"],
      cgpaOrPercentage: "8.6",
      gradeScale: "cgpa_10",
      preferredOpportunities: ["scholarship", "internship"],
      location: "Bengaluru, India",
    });
    expect(valid.success).toBe(true);

    const invalid = ProfileInputSchema.safeParse({
      fullName: "A",
      educationLevel: "",
      college: "",
      courseBranch: "",
      graduationYear: 1800,
      skills: [],
      preferredOpportunities: [],
      location: "",
    });
    expect(invalid.success).toBe(false);
  });

  it("extracts structured notice data and assesses eligibility honestly", () => {
    const extracted = simulateDemoExtraction(SAMPLE_NOTICE_TEXT_FOR_UPLOAD);
    const parsedExtraction = ExtractedNoticeSchema.safeParse(extracted);
    expect(parsedExtraction.success).toBe(true);
    expect(extracted.deadline).toBe("2026-12-22");
    expect(extracted.officialUrl).toBe(
      "https://meridianfoundation.example.org/fellowship-2027"
    );
    expect(extracted.eligibilityCriteria.length).toBeGreaterThan(0);

    const eligibility = simulateDemoEligibility(extracted, DEMO_PROFILE);
    expect(EligibilityAssessmentSchema.safeParse(eligibility).success).toBe(true);
    expect(["eligible", "possibly_eligible"]).toContain(eligibility.status);

    // Profile with missing CGPA should never falsely report guaranteed eligible
    const incompleteProfile = { ...DEMO_PROFILE, cgpaOrPercentage: null };
    const incompleteElig = simulateDemoEligibility(extracted, incompleteProfile);
    expect(incompleteElig.status).not.toBe("eligible");
    expect(incompleteElig.missingInformation.length).toBeGreaterThan(0);

    const tasks = simulateDemoActionPlan(extracted, eligibility);
    expect(tasks.length).toBeGreaterThan(2);
    expect(tasks.some((t) => t.title.toLowerCase().includes("manual submission"))).toBe(true);
  });

  it("detects deadline, CGPA, and document changes between notice versions", () => {
    const v1 = simulateDemoExtraction(
      `APEX CLOUD & AI SUMMER INTERNSHIP 2027
Issued by: Apex Cloud Systems Pvt. Ltd.
Eligibility:
- Minimum CGPA 7.5/10.
Required Documents:
- Resume (PDF)
Deadline: December 14, 2026.`
    );
    const v2 = simulateDemoExtraction(SAMPLE_REVISED_NOTICE_TEXT);
    const diff = simulateDemoComparison(v1, v2);

    expect(NoticeChangeDiffSchema.safeParse(diff).success).toBe(true);
    expect(diff.hasMaterialChanges).toBe(true);
    expect(diff.deadlineChanges.length).toBe(1);
    expect(diff.deadlineChanges[0].newValue).toContain("December 28, 2026");
  });
});
