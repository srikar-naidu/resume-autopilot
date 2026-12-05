export type AtsCheck = {
  id: string;
  outcome: "pass" | "partial" | "fail";
  weight: number;
  detail: string;
  improve: string;
};

export type AtsResult = {
  score: number;
  checks: AtsCheck[];
};

export function analyzeResume(input: {
  extractedText: string;
  pageCount: number;
  email: string;
  phone: string;
  headings: string[];
  skills: string[];
  jobKeywords?: string[];
  hasSelectableText: boolean;
  evidenceCount: number;
  dates: string[];
}) {
  const checks: AtsCheck[] = [];
  const text = input.extractedText;

  checks.push(
    check(
      "extractable_text",
      12,
      input.hasSelectableText && text.replace(/\s/g, "").length > 40,
      "ATS systems need real text, not a scanned image.",
      "Export a text-based PDF (this engine already does).",
      "Text could not be extracted reliably.",
    ),
  );
  checks.push(
    check(
      "single_page",
      12,
      input.pageCount === 1,
      "Many reviewers and some ATS workflows ignore extra pages.",
      "Approve content drops so the resume stays on one page.",
      `Document has ${input.pageCount} page(s).`,
    ),
  );
  checks.push(
    check(
      "email",
      10,
      /@/.test(input.email) || /@/.test(text),
      "Recruiters and parsers look for an email address.",
      "Add an email on the profile (fixed field).",
      "No email detected.",
    ),
  );
  checks.push(
    check(
      "phone",
      6,
      /\d{7,}/.test(input.phone) || /\d{3}[\s.-]?\d{3}[\s.-]?\d{4}/.test(text),
      "A phone number improves reachability.",
      "Add a phone number in Settings / profile.",
      "No phone number detected.",
    ),
  );

  const standard = ["education", "experience", "project", "skill"];
  const headingBlob = input.headings.join(" ").toLowerCase();
  const headingHits = standard.filter((s) => headingBlob.includes(s)).length;
  checks.push({
    id: "section_headings",
    weight: 12,
    outcome: headingHits >= 3 ? "pass" : headingHits >= 1 ? "partial" : "fail",
    detail: `Detected ${headingHits} standard section families.`,
    improve: "Use conventional headings such as Experience, Education, Projects, Skills.",
  });

  checks.push(
    check(
      "reading_order",
      8,
      !/text box|wordart/i.test(text),
      "Simple top-to-bottom reading order parses more reliably than complex floating boxes.",
      "Keep a single-column reconstruction from the template profile.",
      "Layout may confuse reading order.",
    ),
  );

  const dated = input.dates.filter((d) => /(19|20)\d{2}/.test(d)).length;
  checks.push({
    id: "dates",
    weight: 8,
    outcome: dated >= 1 ? "pass" : "partial",
    detail: dated ? "Year values present on dated entries." : "Few parseable dates.",
    improve: "Add years to education and experience.",
  });

  checks.push(
    check(
      "skills_as_text",
      8,
      input.skills.length > 0,
      "Skills should appear as text, not only icons.",
      "Approve skill entities so they render as a comma-separated list.",
      "No skills listed.",
    ),
  );

  const keywords = input.jobKeywords ?? [];
  if (keywords.length) {
    const blob = text.toLowerCase();
    const hits = keywords.filter((k) => blob.includes(k.toLowerCase())).length;
    const ratio = hits / keywords.length;
    checks.push({
      id: "keyword_coverage",
      weight: 12,
      outcome: ratio >= 0.5 ? "pass" : ratio >= 0.2 ? "partial" : "fail",
      detail: `Matched ${hits}/${keywords.length} job keywords already present in the career record.`,
      improve: "Tailor ranking toward existing projects that mention those skills. Do not invent skills.",
    });
  } else {
    checks.push({
      id: "keyword_coverage",
      weight: 6,
      outcome: "partial",
      detail: "No job description provided; coverage scored neutrally.",
      improve: "Paste a job description in Job Tailoring for a targeted check.",
    });
  }

  checks.push({
    id: "evidence",
    weight: 6,
    outcome: input.evidenceCount >= 3 ? "pass" : input.evidenceCount >= 1 ? "partial" : "fail",
    detail: `${input.evidenceCount} evidence URL(s) on included items.`,
    improve: "Attach GitHub PR URLs or certificate links.",
  });

  checks.push({
    id: "bullet_clarity",
    weight: 6,
    outcome: /\b(built|led|won|created|developed|shipped|merged|designed|implemented)\b/i.test(text)
      ? "pass"
      : "partial",
    detail: "Looks for verb-led accomplishment phrasing.",
    improve: "Start bullets with a concrete verb using only known facts.",
  });

  const points = checks.reduce((sum, c) => {
    const m = c.outcome === "pass" ? 1 : c.outcome === "partial" ? 0.5 : 0;
    return sum + m * c.weight;
  }, 0);
  const max = checks.reduce((s, c) => s + c.weight, 0);
  const score = Math.round((points / max) * 100);
  return { score, checks } satisfies AtsResult;
}

function check(
  id: string,
  weight: number,
  ok: boolean,
  why: string,
  improve: string,
  failDetail?: string,
): AtsCheck {
  return {
    id,
    weight,
    outcome: ok ? "pass" : "fail",
    detail: ok ? why : failDetail || why,
    improve,
  };
}

export function safeImproveText(text: string) {
  return text
    .replace(/\s+/g, " ")
    .replace(/\b(very|really|extremely)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}
