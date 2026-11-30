import type { LiveAgentEvent } from "@/types/notice2action";

export function formatSseEvent(event: LiveAgentEvent): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
}

export async function parseNoticeInputFromFormData(formData: FormData): Promise<{
  sourceType: "pdf" | "text";
  sourceFilename: string | null;
  rawText: string;
  pageCount: number | null;
}> {
  const file = formData.get("file");
  const pastedText = formData.get("noticeText");

  if (file instanceof File && file.size > 0) {
    const { extractTextFromPdfBuffer } = await import("@/lib/pdf/extract");
    const arrayBuffer = await file.arrayBuffer();
    const extracted = await extractTextFromPdfBuffer(arrayBuffer);
    return {
      sourceType: "pdf",
      sourceFilename: file.name,
      rawText: extracted.text,
      pageCount: extracted.pageCount,
    };
  }

  if (typeof pastedText === "string" && pastedText.trim().length >= 30) {
    return {
      sourceType: "text",
      sourceFilename: "pasted-notice.txt",
      rawText: pastedText.trim(),
      pageCount: 1,
    };
  }

  throw new Error(
    "Please upload a text-based PDF file or paste at least 30 characters of notice text."
  );
}
