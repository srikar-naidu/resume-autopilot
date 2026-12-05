import { z } from "zod";

const inboxSchema = z.object({
  entityType: z.enum([
    "EDUCATION",
    "EXPERIENCE",
    "PROJECT",
    "SKILL",
    "ACHIEVEMENT",
    "CERTIFICATION",
    "CONTRIBUTION",
    "COURSE",
    "LEADERSHIP",
  ]),
  title: z.string(),
  organization: z.string().default(""),
  date: z.string().default(""),
  description: z.string().default(""),
  technologies: z.array(z.string()).default([]),
  evidenceUrl: z.string().default(""),
  suggestedBullet: z.string().default(""),
});

export type InboxExtraction = z.infer<typeof inboxSchema>;

export async function extractAchievementFromText(text: string): Promise<InboxExtraction> {
  const heuristic = heuristicExtract(text);
  const key = process.env.OPENAI_API_KEY;
  if (!key) return heuristic;

  try {
    const res = await fetch(`${process.env.AI_BASE_URL || "https://api.openai.com/v1"}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-4o-mini",
        response_format: { type: "json_object" },
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "Extract a resume achievement as JSON. Never invent metrics, technologies, dates, or employers that are not in the user text. If unknown, use empty strings. Fields: entityType, title, organization, date, description, technologies, evidenceUrl, suggestedBullet.",
          },
          { role: "user", content: text },
        ],
      }),
    });
    if (!res.ok) return heuristic;
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = json.choices?.[0]?.message?.content;
    if (!content) return heuristic;
    const parsed = inboxSchema.safeParse(JSON.parse(content));
    if (!parsed.success) return heuristic;
    return stripInventedDigits(parsed.data, text);
  } catch {
    return heuristic;
  }
}

export function heuristicExtract(text: string): InboxExtraction {
  const lower = text.toLowerCase();
  let entityType: InboxExtraction["entityType"] = "ACHIEVEMENT";
  if (/intern/.test(lower)) entityType = "EXPERIENCE";
  else if (/certif/.test(lower)) entityType = "CERTIFICATION";
  else if (/hackathon|won|place|award/.test(lower)) entityType = "ACHIEVEMENT";
  else if (/project|built|developed/.test(lower)) entityType = "PROJECT";
  else if (/course/.test(lower)) entityType = "COURSE";
  else if (/lead|president|chair/.test(lower)) entityType = "LEADERSHIP";

  const techMatches = text.match(
    /\b(Next\.js|React|Node\.js|TypeScript|Python|Go|Rust|Java|PostgreSQL|Supabase|AWS|Docker|Kubernetes|Prisma)\b/gi,
  );
  const title = text.split(/[.!\n]/)[0]?.slice(0, 120) || "Untitled achievement";
  return {
    entityType,
    title: title.trim(),
    organization: "",
    date: "",
    description: text.trim(),
    technologies: [...new Set((techMatches ?? []).map((t) => t))],
    evidenceUrl: text.match(/https?:\/\/\S+/)?.[0] ?? "",
    suggestedBullet: toBullet(text),
  };
}

export function toBullet(text: string) {
  const one = text.replace(/\s+/g, " ").trim();
  const clipped = one.length > 180 ? `${one.slice(0, 177)}…` : one;
  if (/^[A-Z][a-z]+ed\b/.test(clipped) || /^(Built|Led|Won|Created|Developed|Shipped)\b/.test(clipped)) {
    return clipped;
  }
  return clipped;
}

export function stripInventedDigits<T extends { suggestedBullet?: string; description?: string }>(
  value: T,
  source: string,
): T {
  const sourceDigits = new Set((source.match(/\d+/g) ?? []).join(""));
  const check = (s?: string) => {
    if (!s) return s;
    const digits = s.match(/\d+/g) ?? [];
    if (digits.some((d) => ![...d].every((ch) => sourceDigits.has(ch)) && !source.includes(d))) {
      return s.replace(/\d+(\.\d+)?%?/g, (m) => (source.includes(m) ? m : "")).replace(/\s+/g, " ").trim();
    }
    return s;
  };
  return {
    ...value,
    suggestedBullet: check(value.suggestedBullet),
    description: check(value.description),
  };
}

export function bulletFromFacts(input: {
  title: string;
  description: string;
  organization?: string;
  technologies?: string[];
  evidenceUrl?: string;
}) {
  const tech =
    input.technologies && input.technologies.length
      ? ` using ${input.technologies.slice(0, 4).join(", ")}`
      : "";
  const org = input.organization ? ` at ${input.organization}` : "";
  const fact = input.description.replace(/\s+/g, " ").trim() || input.title;
  const base = `${fact}${org}${tech}`.replace(/\s+/g, " ").trim();
  return base.length > 220 ? `${base.slice(0, 217)}…` : base;
}
