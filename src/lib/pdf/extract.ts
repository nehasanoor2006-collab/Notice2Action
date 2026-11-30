import { extractText, getDocumentProxy } from "unpdf";

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  pages: { pageNumber: number; text: string }[];
  characterCount: number;
}

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB

export async function extractTextFromPdfBuffer(
  buffer: ArrayBuffer | Uint8Array
): Promise<PdfExtractionResult> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);

  if (bytes.byteLength === 0) {
    throw new Error("The uploaded PDF file is empty.");
  }

  if (bytes.byteLength > MAX_PDF_BYTES) {
    throw new Error("PDF exceeds the 10 MB maximum file size limit.");
  }

  // Verify PDF magic header (%PDF-)
  const header = new TextDecoder().decode(bytes.slice(0, 5));
  if (!header.startsWith("%PDF-")) {
    throw new Error("Invalid PDF file format. Please upload a valid .pdf document.");
  }

  const pdf = await getDocumentProxy(bytes);
  const { totalPages, text: pageTexts } = await extractText(pdf, {
    mergePages: false,
  });

  const pagesArray = Array.isArray(pageTexts) ? pageTexts : [String(pageTexts ?? "")];
  const pages = pagesArray.map((content, idx) => ({
    pageNumber: idx + 1,
    text: content.replace(/\u0000/g, "").trim(),
  }));

  const combinedText = pages
    .filter((p) => p.text.length > 0)
    .map((p) => `[Page ${p.pageNumber}]\n${p.text}`)
    .join("\n\n");

  const characterCount = combinedText.replace(/\s+/g, " ").trim().length;

  if (characterCount < 30) {
    throw new Error(
      "No selectable text could be extracted from this PDF (it may be a scanned image). Please paste the notice text manually or upload a text-based PDF."
    );
  }

  return {
    text: combinedText,
    pageCount: totalPages || pages.length,
    pages,
    characterCount,
  };
}
