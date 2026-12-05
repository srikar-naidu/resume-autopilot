import { describe, expect, it } from "vitest";
import { detectResumeKind } from "@/lib/files/validate";

describe("file validation", () => {
  it("accepts PDF magic", () => {
    const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
    expect(detectResumeKind("resume.pdf", "application/pdf", bytes)).toBe("pdf");
  });

  it("rejects text files", () => {
    const bytes = new TextEncoder().encode("hello world file");
    expect(() => detectResumeKind("resume.txt", "text/plain", bytes)).toThrow();
  });
});
