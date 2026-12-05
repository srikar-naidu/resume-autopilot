import { z } from "zod";

export const templateProfileSchema = z.object({
  page: z.object({
    widthPt: z.number(),
    heightPt: z.number(),
    margin: z.object({
      top: z.number(),
      right: z.number(),
      bottom: z.number(),
      left: z.number(),
    }),
  }),
  fonts: z.object({
    primary: z.string(),
    fallback: z.array(z.string()),
  }),
  colors: z.object({
    text: z.string(),
    heading: z.string(),
    link: z.string(),
    divider: z.string(),
  }),
  type: z.object({
    nameSize: z.number(),
    sectionSize: z.number(),
    bodySize: z.number(),
    metaSize: z.number(),
    headingWeight: z.number(),
    bodyWeight: z.number(),
    minBodySize: z.number(),
  }),
  layout: z.object({
    columns: z.number(),
    headerAlign: z.enum(["left", "center", "right"]),
    bulletGlyph: z.string(),
    sectionDivider: z.enum(["line", "none", "space"]),
  }),
  sections: z.array(
    z.object({
      id: z.string(),
      heading: z.string(),
      order: z.number(),
    }),
  ),
  limitations: z.array(z.string()),
});

export type TemplateProfilePayload = z.infer<typeof templateProfileSchema>;

export function defaultTemplateProfile(
  limitations: string[] = [],
): TemplateProfilePayload {
  return {
    page: {
      widthPt: 612,
      heightPt: 792,
      margin: { top: 36, right: 48, bottom: 36, left: 48 },
    },
    fonts: {
      primary: "Times-Roman",
      fallback: ["Times-Roman", "Times", "Georgia", "serif"],
    },
    colors: {
      text: "#000000",
      heading: "#000000",
      link: "#0563C1",
      divider: "#333333",
    },
    type: {
      nameSize: 18,
      sectionSize: 12,
      bodySize: 10,
      metaSize: 9,
      headingWeight: 700,
      bodyWeight: 400,
      minBodySize: 9,
    },
    layout: {
      columns: 1,
      headerAlign: "center",
      bulletGlyph: "•",
      sectionDivider: "line",
    },
    sections: [
      { id: "education", heading: "Education", order: 1 },
      { id: "experience", heading: "Experience", order: 2 },
      { id: "projects", heading: "Projects", order: 3 },
      { id: "skills", heading: "Skills", order: 4 },
      { id: "achievements", heading: "Achievements", order: 5 },
    ],
    limitations,
  };
}
