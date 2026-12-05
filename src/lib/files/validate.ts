const MAX_BYTES = 8 * 1024 * 1024;

export type AllowedResumeKind = "pdf" | "docx";

export function detectResumeKind(filename: string, mime: string, bytes: Uint8Array): AllowedResumeKind {
  if (bytes.length > MAX_BYTES) {
    throw new Error("File exceeds the 8 MB upload limit.");
  }
  if (bytes.length < 4) throw new Error("File is empty or too small.");

  const pdfMagic = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  const zipMagic = bytes[0] === 0x50 && bytes[1] === 0x4b;

  const lower = filename.toLowerCase();
  const isPdfMime = mime === "application/pdf" || lower.endsWith(".pdf");
  const isDocxMime =
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    lower.endsWith(".docx");

  if (pdfMagic && isPdfMime) return "pdf";
  if (zipMagic && isDocxMime) return "docx";

  throw new Error("Only PDF and DOCX resumes are supported.");
}
