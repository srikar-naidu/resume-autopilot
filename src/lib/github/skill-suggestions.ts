import type { GithubRepositorySkills } from "@/lib/github/types";

export type GithubRepositoryReference = {
  repoFullName: string;
  htmlUrl: string;
};

export type GithubSkillSuggestion = {
  name: string;
  category: GithubSkillCategory;
  sourceKey: string;
  aliases: string[];
  repositories: GithubRepositoryReference[];
};

export const GITHUB_SKILL_CATEGORIES = [
  "Languages",
  "Frameworks",
  "LLM & GenAI",
  "RAG techniques",
  "Databases",
  "Cloud & DevOps",
  "Tools",
  "Other skills",
] as const;

export type GithubSkillCategory = (typeof GITHUB_SKILL_CATEGORIES)[number];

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
  /^(?:languages?|programming\s+languages?|frameworks?|tools?|tooling\s*&\s*cloud|tools?\s*&\s*cloud|llm\s*&\s*genai|data\s*&\s*storage|databases?|cloud(?:\s*&\s*infrastructure)?|evaluation|frontend|backend|devops|ai\s*&\s*ml|rag(?:\s+techniques)?|retrieval(?:\s*&\s*rag)?)\s*:\s*/i;

const LANGUAGE_SKILLS = new Set([
  "assembly",
  "bash",
  "batchfile",
  "c",
  "cpp",
  "csharp",
  "css",
  "dart",
  "elixir",
  "go",
  "haskell",
  "html",
  "java",
  "javascript",
  "julia",
  "kotlin",
  "lua",
  "matlab",
  "objectivec",
  "perl",
  "php",
  "powershell",
  "python",
  "r",
  "ruby",
  "rust",
  "scala",
  "shell",
  "sql",
  "swift",
  "typescript",
  "visualbasic",
]);

const FRAMEWORK_SKILLS = new Set([
  "angular",
  "django",
  "express",
  "fastapi",
  "flask",
  "gatsby",
  "nextjs",
  "nestjs",
  "nodejs",
  "nuxt",
  "react",
  "svelte",
  "vue",
]);

const DATABASE_SKILLS = new Set([
  "chroma",
  "convex",
  "dynamodb",
  "firebase",
  "mariadb",
  "mongodb",
  "mysql",
  "pinecone",
  "postgresql",
  "qdrant",
  "redis",
  "sqlite",
  "supabase",
  "weaviate",
]);

const CLOUD_DEVOPS_SKILLS = new Set([
  "aws",
  "azure",
  "cloudflare",
  "digitalocean",
  "docker",
  "gcp",
  "googlecloud",
  "kubernetes",
  "linux",
  "netlify",
  "terraform",
  "vercel",
]);

const LLM_SKILLS = new Set([
  "anthropic",
  "gemini",
  "groq",
  "huggingface",
  "langchain",
  "ollama",
  "openai",
  "sarvam",
]);

const TOOL_SKILLS = new Set(["figma", "git", "github", "postman", "prisma", "playwright"]);

export function normalizeSkillName(name: string) {
  const compact = name.trim().normalize("NFKC").toLowerCase().replace(/[\s._\/-]+/g, "");
  return SKILL_ALIASES[compact] ?? compact;
}

export function isGithubSkillCategory(value: unknown): value is GithubSkillCategory {
  return typeof value === "string" && GITHUB_SKILL_CATEGORIES.some((category) => category === value);
}

export function classifyGithubSkillCategory(
  name: string,
  signal: "language" | "topic" = "topic",
): GithubSkillCategory {
  if (signal === "language") return "Languages";
  const key = normalizeSkillName(name);
  const words = name.toLowerCase().replace(/[_-]+/g, " ");
  if (/\brag\b|retrieval.?augmented|vector.?search|vector.?store|vector.?database|embedding/i.test(words)) {
    return "RAG techniques";
  }
  if (
    /\bllm\b|gen(?:erative)?[\s-]?ai|large[\s-]+language[\s-]+model/i.test(words) ||
    LLM_SKILLS.has(key) ||
    key.startsWith("gpt") ||
    key.startsWith("claude") ||
    key.startsWith("gemini")
  ) {
    return "LLM & GenAI";
  }
  if (key.startsWith("llamaindex")) return "RAG techniques";
  if (LANGUAGE_SKILLS.has(key)) return "Languages";
  if (FRAMEWORK_SKILLS.has(key)) return "Frameworks";
  if (DATABASE_SKILLS.has(key)) return "Databases";
  if (CLOUD_DEVOPS_SKILLS.has(key)) return "Cloud & DevOps";
  if (TOOL_SKILLS.has(key)) return "Tools";
  return "Other skills";
}

export function getGithubSkillCategory(payload: unknown, name: string): GithubSkillCategory {
  if (typeof payload === "object" && payload !== null && !Array.isArray(payload)) {
    const category = (payload as Record<string, unknown>).category;
    if (isGithubSkillCategory(category)) return category;
  }
  return classifyGithubSkillCategory(name);
}

export function getSkillCategoryFromMetadata(metadata: unknown): GithubSkillCategory | undefined {
  if (typeof metadata !== "object" || metadata === null || Array.isArray(metadata)) return undefined;
  const category = (metadata as Record<string, unknown>).skillCategory;
  return isGithubSkillCategory(category) ? category : undefined;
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
      category: GithubSkillCategory;
      aliases: Set<string>;
      repositories: Map<string, GithubRepositoryReference>;
    }
  >();

  const categoryPriority = (category: GithubSkillCategory) => GITHUB_SKILL_CATEGORIES.indexOf(category);

  for (const repository of repositories) {
    const repoReference = { repoFullName: repository.repoFullName, htmlUrl: repository.htmlUrl };
    const addSignal = (rawName: string, category: GithubSkillCategory) => {
      const name = rawName.trim();
      const key = normalizeSkillName(name);
      if (!key) return;

      const candidate = candidates.get(key) ?? {
        name: displaySkillName(name, key),
        category,
        aliases: new Set<string>(),
        repositories: new Map<string, GithubRepositoryReference>(),
      };
      if (categoryPriority(category) < categoryPriority(candidate.category)) candidate.category = category;
      candidate.aliases.add(name);
      candidate.repositories.set(repository.repoFullName.toLowerCase(), repoReference);
      candidates.set(key, candidate);
    };

    for (const language of repository.languages) addSignal(language, "Languages");
    for (const topic of repository.topics) addSignal(topic, classifyGithubSkillCategory(topic));
  }

  return [...candidates.entries()]
    .map(([key, candidate]) => ({
      name: candidate.name,
      category: candidate.category,
      sourceKey: githubSkillSourceKey(key),
      aliases: [...candidate.aliases].sort((a, b) => a.localeCompare(b)),
      repositories: [...candidate.repositories.values()].sort((a, b) => a.repoFullName.localeCompare(b.repoFullName)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
