export type DraftEntity = {
  type:
    | "PROFILE_FIELD"
    | "EDUCATION"
    | "EXPERIENCE"
    | "PROJECT"
    | "SKILL"
    | "ACHIEVEMENT"
    | "CERTIFICATION"
    | "CONTRIBUTION"
    | "COURSE"
    | "LEADERSHIP";
  title: string;
  description: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  evidenceUrl: string;
  metadata?: Record<string, unknown>;
};

/** A hyperlink recovered from a PDF link annotation (URL + the visible text it covers). */
export type ParsedLink = {
  url: string;
  anchor: string;
};

export type ParseResult = {
  rawText: string;
  profile: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    linkedin: string;
    github: string;
    college: string;
    degree: string;
    graduationYear: string;
  };
  entities: DraftEntity[];
  sectionOrder: string[];
  limitations: string[];
};

const SECTION_MAP: Record<string, string> = {
  education: "education",
  academic: "education",
  experience: "experience",
  employment: "experience",
  work: "experience",
  professional: "experience",
  project: "projects",
  projects: "projects",
  skill: "skills",
  skills: "skills",
  technical: "skills",
  achievement: "achievements",
  achievements: "achievements",
  award: "achievements",
  awards: "achievements",
  certification: "certifications",
  certifications: "certifications",
  certificates: "certifications",
  leadership: "leadership",
  course: "courses",
  coursework: "courses",
};

function normalize(text: string) {
  return text.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ").trim();
}

function headingId(line: string): string | null {
  const cleaned = line.replace(/[:·•\-–—]/g, " ").trim().toLowerCase();
  if (cleaned.length > 40) return null;
  for (const [key, id] of Object.entries(SECTION_MAP)) {
    if (cleaned === key || cleaned.startsWith(key + " ")) return id;
  }
  return null;
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}/;
const URL_RE = /https?:\/\/[^\s)]+/gi;
const YEAR_RE = /(19|20)\d{2}/g;

function firstUrl(text: string, pred: (u: string) => boolean) {
  const urls = text.match(URL_RE) ?? [];
  return urls.find(pred) ?? "";
}

const BULLET_PREFIX = /^\s*[-•●◦*·▪‣]\s+/;
// Entry titles start with a capital letter or digit; wrapped bullet text usually resumes lowercase.
const ENTRY_TITLE_RE = /^[A-Z0-9]/;
const CONTINUATION_LABEL =
  /^(stack|tech|technolog(y|ies)|tools?|links?|url|github|live|demo|website|impact|results?|location|duration)\b\s*[:—-]/i;
const LIST_SECTIONS = new Set(["certifications", "achievements", "courses"]);

function stripBullet(line: string) {
  return line.replace(/^\s*[-•●◦*·▪‣]\s*/, "").trim();
}

function isDateOnly(line: string) {
  const stripped = line
    .replace(/\b(present|current|now|to)\b/gi, "")
    .replace(/[\d\s().,–—\-/|]/g, "");
  return stripped.length === 0;
}

/**
 * Split a section body into per-entry blocks.
 * Text extracted from PDFs often has no blank lines, so we also segment on bullets
 * (list sections) and on title lines that precede a bullet (header sections).
 */
function splitSectionBlocks(sectionText: string, sectionId: string): string[] {
  const lines = sectionText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const byBlank = sectionText
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (byBlank.length > 1) return byBlank;

  const out: string[] = [];
  if (LIST_SECTIONS.has(sectionId)) {
    for (const line of lines) {
      if (!out.length || BULLET_PREFIX.test(line)) out.push(line);
      else out[out.length - 1] += `\n${line}`;
    }
    return out;
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1];
    // A new entry is a title line (capitalised, not a bullet/label/date) that introduces bullets.
    const startsEntry =
      i === 0 ||
      (!BULLET_PREFIX.test(line) &&
        !CONTINUATION_LABEL.test(line) &&
        !isDateOnly(line) &&
        ENTRY_TITLE_RE.test(line) &&
        next !== undefined &&
        BULLET_PREFIX.test(next));
    if (startsEntry) out.push(line);
    else out[out.length - 1] += `\n${line}`;
  }
  return out;
}

function parseDateRange(text: string): { startDate: string; endDate: string } {
  const years = [...text.matchAll(YEAR_RE)].map((m) => m[0]);
  if (years.length >= 2) return { startDate: years[0], endDate: years[1] };
  if (years.length === 1) {
    const present = /present|current|now/i.test(text);
    return { startDate: years[0], endDate: present ? "Present" : years[0] };
  }
  return { startDate: "", endDate: "" };
}

function bullets(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.replace(/^\s*[-•●◦*]\s*/, "").trim())
    .filter((l) => l.length > 8);
}

export function parseResumeText(input: string, links: ParsedLink[] = []): ParseResult {
  const rawText = normalize(input);
  const limitations: string[] = [];
  if (!rawText) {
    return {
      rawText,
      profile: emptyProfile(),
      entities: [],
      sectionOrder: [],
      limitations: ["EMPTY_TEXT"],
    };
  }

  const lines = rawText.split("\n").map((l) => l.trim()).filter((l, i, arr) => l || arr[i - 1]);
  const fullName = guessName(lines);
  const joined = rawText;
  const email = joined.match(EMAIL_RE)?.[0] ?? "";
  const phone = joined.match(PHONE_RE)?.[0] ?? "";
  const linkedin =
    firstUrl(joined, (u) => /linkedin\.com/i.test(u)) ||
    links.find((l) => /linkedin\.com/i.test(l.url))?.url ||
    "";
  const github =
    firstUrl(joined, (u) => /github\.com/i.test(u)) ||
    links.find((l) => /github\.com/i.test(l.url))?.url ||
    "";
  const website = firstUrl(joined, (u) => !/linkedin\.com|github\.com/i.test(u));

  const sections: { id: string; heading: string; body: string }[] = [];
  let current: { id: string; heading: string; lines: string[] } | null = null;
  const preamble: string[] = [];

  for (const line of lines) {
    const id = headingId(line);
    if (id) {
      if (current) sections.push({ id: current.id, heading: current.heading, body: current.lines.join("\n") });
      current = { id, heading: line, lines: [] };
    } else if (current) {
      current.lines.push(line);
    } else {
      preamble.push(line);
    }
  }
  if (current) sections.push({ id: current.id, heading: current.heading, body: current.lines.join("\n") });

  const location = guessLocation(preamble.join(" | "));
  const entities: DraftEntity[] = [];
  let college = "";
  let degree = "";
  let graduationYear = "";

  for (const section of sections) {
    if (section.id === "skills") {
      const skills = section.body
        .split(/[,|•\n]/)
        .map((s) => s.replace(/^[-–]\s*/, "").trim())
        .filter((s) => s.length > 1 && s.length < 40);
      for (const skill of unique(skills)) {
        entities.push(baseEntity("SKILL", skill));
      }
      continue;
    }

    const blocks = splitSectionBlocks(section.body, section.id);
    for (const block of blocks) {
      const first = stripBullet(block.split("\n")[0] ?? block);
      const { startDate, endDate } = parseDateRange(block);
      const desc = bullets(block).slice(1).join("\n") || block.split("\n").slice(1).join("\n");
      if (section.id === "education") {
        college = college || first;
        const deg = block.match(/\b(B\.?Tech|B\.?S\.?|M\.?S\.?|M\.?Tech|MBA|Ph\.?D|Bachelor|Master|B\.E\.)[^,\n]*/i);
        degree = degree || deg?.[0] || "";
        graduationYear = graduationYear || endDate;
        entities.push({
          ...baseEntity("EDUCATION", first),
          description: desc,
          organization: first,
          startDate,
          endDate,
        });
      } else if (section.id === "experience") {
        entities.push({
          ...baseEntity("EXPERIENCE", first),
          description: desc || block,
          organization: first,
          startDate,
          endDate,
        });
      } else if (section.id === "projects") {
        entities.push({
          ...baseEntity("PROJECT", first),
          description: desc || block,
          startDate,
          endDate,
          evidenceUrl: firstUrl(block, () => true),
        });
      } else if (section.id === "certifications") {
        entities.push({
          ...baseEntity("CERTIFICATION", first),
          description: desc,
          organization: "",
          endDate,
        });
      } else if (section.id === "leadership") {
        entities.push({
          ...baseEntity("LEADERSHIP", first),
          description: desc || block,
          startDate,
          endDate,
        });
      } else if (section.id === "courses") {
        entities.push({
          ...baseEntity("COURSE", first),
          description: desc || block,
        });
      } else if (section.id === "achievements") {
        entities.push({
          ...baseEntity("ACHIEVEMENT", first),
          description: desc || block,
          endDate,
        });
      }
    }
  }

  const sectionOrder = unique(sections.map((s) => s.id));

  for (const entity of entities) {
    if (!entity.evidenceUrl) entity.evidenceUrl = matchEvidenceUrl(entity.title, links);
  }

  return {
    rawText,
    profile: {
      fullName,
      email,
      phone,
      location,
      website,
      linkedin,
      github,
      college,
      degree,
      graduationYear,
    },
    entities,
    sectionOrder,
    limitations,
  };
}

function emptyProfile() {
  return {
    fullName: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    linkedin: "",
    github: "",
    college: "",
    degree: "",
    graduationYear: "",
  };
}

function guessName(lines: string[]) {
  const candidate = lines.find(
    (l) =>
      l.length > 3 &&
      l.length < 60 &&
      !EMAIL_RE.test(l) &&
      !/^https?:/i.test(l) &&
      !headingId(l) &&
      /[A-Za-z]/.test(l),
  );
  return candidate ?? "";
}

const LOCATION_PART_RE = /^[A-Z][A-Za-z.'-]*(?:\s[A-Z][A-Za-z.'-]*)*,\s*[A-Z][A-Za-z.'-]*(?:\s[A-Z][A-Za-z.'-]*)*$/;

function guessLocation(text: string) {
  // "City, ST" / "City, State"
  const strict = text.match(/\b([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?,\s*[A-Z]{2,})\b/);
  if (strict) return strict[0];
  // "City, Country" (e.g. "Hyderabad, India") — check each contact segment.
  for (const part of text.split("|")) {
    const candidate = part.trim();
    if (LOCATION_PART_RE.test(candidate)) return candidate;
  }
  return "";
}

function baseEntity(type: DraftEntity["type"], title: string): DraftEntity {
  return {
    type,
    title: title.slice(0, 200),
    description: "",
    organization: "",
    location: "",
    startDate: "",
    endDate: "",
    evidenceUrl: "",
  };
}

function unique(items: string[]) {
  return [...new Set(items.map((s) => s.trim()).filter(Boolean))];
}

function normalizeKey(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Match a parsed entity to a PDF link annotation whose anchor text is its title. */
function matchEvidenceUrl(title: string, links: ParsedLink[]) {
  const key = normalizeKey(title);
  if (key.length < 6) return "";
  const hit = links.find((l) => {
    const anchor = normalizeKey(l.anchor);
    return anchor.length >= 6 && (anchor.startsWith(key) || key.startsWith(anchor));
  });
  return hit?.url ?? "";
}
