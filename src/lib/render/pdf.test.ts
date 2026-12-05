import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { renderResumePdf } from "@/lib/render/pdf";
import { defaultTemplateProfile } from "@/lib/template/schema";
import type { CareerEntity, CareerProfile } from "@prisma/client";

describe("PDF render", () => {
  it("emits a one-page selectable PDF containing the name", async () => {
    const profile = {
      id: "p",
      userId: "u",
      fullName: "Jane Developer",
      email: "jane@example.com",
      phone: "555-010-2030",
      location: "Austin, TX",
      website: "",
      linkedin: "",
      github: "https://github.com/jane",
      college: "University of Example",
      degree: "B.S.",
      graduationYear: "2023",
      targetRole: "",
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies CareerProfile;

    const project = {
      id: "1",
      userId: "u",
      type: "PROJECT",
      title: "Healthcare platform",
      description: "Built patient intake with Next.js and Supabase.",
      organization: "",
      location: "",
      startDate: "2024",
      endDate: "2024",
      source: "manual",
      sourceKey: "",
      evidenceUrl: "",
      verificationStatus: "unverified",
      approvalStatus: "approved",
      includeInResume: true,
      priority: 0,
      metadata: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      score: 1,
    } as CareerEntity & { score: number };

    const { bytes, pageCount, text } = await renderResumePdf({
      profile,
      template: defaultTemplateProfile(),
      entities: [project],
    });
    expect(pageCount).toBe(1);
    expect(text).toContain("Jane Developer");
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(1);
  });
});
