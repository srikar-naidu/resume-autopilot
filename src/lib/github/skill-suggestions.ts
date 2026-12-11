import type { GithubRepositorySkills } from "@/lib/github/types";

export type GithubRepositoryReference = {
  repoFullName: string;
  htmlUrl: string;
};

export type GithubSkillSuggestion = {
  name: string;
  sourceKey: string;
  aliases: string[];
  repositories: GithubRepositoryReference[];
};

const SKILL_ALIASES: Record<string, string> = {
  csharp: "csharp",
  "c#": "csharp",
  cpp: "cpp",
  "c++": "cpp",
  cplusplus: "cpp",
  dotnet: "dotnet",
  ecmascript: "javascript",
  express: "express",
  expressjs: "express",
  go: "go",
  golang: "go",
  javascript: "javascript",
  js: "javascript",
  kubernetes: "kubernetes",
  k8s: "kubernetes",
  next: "nextjs",
  nextjs: "nextjs",
  net: "dotnet",
  node: "nodejs",
  nodejs: "nodejs",
  postgres: "postgresql",
  postgresql: "postgresql",
  python: "python",
  python3: "python",
  react: "react",
  reactjs: "react",
  svelte: "svelte",
  sveltejs: "svelte",
  ts: "typescript",
  typescript: "typescript",
  vue: "vue",
  vuejs: "vue",
};

const SKILL_NAMES: Record<string, string> = {
  api: "API",
  aws: "AWS",
  csharp: "C#",
  css: "CSS",
  cpp: "C++",
  devops: "DevOps",
  dotnet: ".NET",
  express: "Express",
  go: "Go",
  graphql: "GraphQL",
  html: "HTML",
  jwt: "JWT",
  javascript: "JavaScript",
  kubernetes: "Kubernetes",
  nextjs: "Next.js",
  nodejs: "Node.js",
  postgresql: "PostgreSQL",
  python: "Python",
  react: "React",
  sql: "SQL",
  svelte: "Svelte",
  typescript: "TypeScript",
  ui: "UI",
  vue: "Vue",
};

const SKILL_CATEGORY_PREFIX =
  /^(?:languages?|programming\s+languages?|frameworks?|tools?|tooling\s*&\s*cloud|llm\s*&\s*genai|data\s*&\s*storage|databases?|cloud(?:\s*&\s*infrastructure)?|evaluation|frontend|backend|devops|ai\s*&\s*ml)\s*:\s*/i;

export function normalizeSkillName(name: string) {
  const compact = name.trim().normalize("NFKC").toLowerCase().replace(/[\s._\/-]+/g, "");
  return SKILL_ALIASES[compact] ?? compact;
}

function getResumeSkillKeys(existingSkills: string[]) {
  return new Set(
    existingSkills.flatMap((skill) =>
      skill
        .trim()
        .replace(SKILL_CATEGORY_PREFIX, "")
        .split(/[,;|•\n]+/)
        .map(normalizeSkillName)
        .filter(Boolean),
    ),
  );
}

export function filterInboxItemsNotAlreadyOnResume<T extends { entityType: string; title: string }>(
  items: T[],
  existingSkills: string[],
): T[] {
  const resumeSkills = getResumeSkillKeys(existingSkills);
  return items.filter(
    (item) => item.entityType !== "SKILL" || !resumeSkills.has(normalizeSkillName(item.title)),
  );
}

export function githubSkillSourceKey(name: string) {
  return `github:skill:${normalizeSkillName(name)}`;
}

export function filterGithubSkillsNotInResume(
  suggestions: GithubSkillSuggestion[],
  existingSkills: string[],
): GithubSkillSuggestion[] {
  const existing = getResumeSkillKeys(existingSkills);
  return suggestions.filter((suggestion) => !existing.has(normalizeSkillName(suggestion.name)));
}

export function findStaleGithubSkillSuggestionIds(
  existingItems: { id: string; title: string; source: string; status: string }[],
  currentSuggestions: GithubSkillSuggestion[],
): string[] {
  const currentSkills = new Set(currentSuggestions.map((suggestion) => normalizeSkillName(suggestion.name)));
  return existingItems
    .filter(
      (item) =>
        item.source === "github" &&
        (item.status === "pending" || item.status === "deferred") &&
        !currentSkills.has(normalizeSkillName(item.title)),
    )
    .map((item) => item.id);
}

function displaySkillName(name: string, key: string) {
  const canonical = SKILL_NAMES[key];
  if (canonical) return canonical;
  return name
    .trim()
    .replace(/[._-]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function collectGithubSkillSuggestions(repositories: GithubRepositorySkills[]): GithubSkillSuggestion[] {
  const candidates = new Map<
    string,
    {
      name: string;
      aliases: Set<string>;
      repositories: Map<string, GithubRepositoryReference>;
    }
  >();

  for (const repository of repositories) {
    const repoReference = { repoFullName: repository.repoFullName, htmlUrl: repository.htmlUrl };
    for (const rawName of [...repository.languages, ...repository.topics]) {
      const name = rawName.trim();
      const key = normalizeSkillName(name);
      if (!key) continue;

      const candidate = candidates.get(key) ?? {
        name: displaySkillName(name, key),
        aliases: new Set<string>(),
        repositories: new Map<string, GithubRepositoryReference>(),
      };
      candidate.aliases.add(name);
      candidate.repositories.set(repository.repoFullName.toLowerCase(), repoReference);
      candidates.set(key, candidate);
    }
  }

  return [...candidates.entries()]
    .map(([key, candidate]) => ({
      name: candidate.name,
      sourceKey: githubSkillSourceKey(key),
      aliases: [...candidate.aliases].sort((a, b) => a.localeCompare(b)),
      repositories: [...candidate.repositories.values()].sort((a, b) => a.repoFullName.localeCompare(b.repoFullName)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
