import type { GithubRepositoryLanguages } from "@/lib/github/types";

export type GithubSkillSuggestion = {
  language: string;
  repoFullName: string;
  evidenceUrl: string;
  createdAt: string;
  sourceKey: string;
};

export function normalizeSkillName(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

export function githubSkillSourceKey(language: string) {
  return `github:skill:${normalizeSkillName(language)}`;
}

export function findGithubSkillSuggestions(
  repositories: GithubRepositoryLanguages[],
  since: Date,
  existingSkills: string[],
  existingSuggestionKeys: string[],
): GithubSkillSuggestion[] {
  const knownSkills = new Set(existingSkills.map(normalizeSkillName));
  const knownSuggestionKeys = new Set(existingSuggestionKeys);
  const suggestions: GithubSkillSuggestion[] = [];

  for (const repository of repositories) {
    const createdAt = new Date(repository.createdAt).getTime();
    if (!Number.isFinite(createdAt) || createdAt < since.getTime()) continue;

    for (const language of repository.languages) {
      const normalizedLanguage = normalizeSkillName(language);
      const sourceKey = githubSkillSourceKey(language);
      if (!normalizedLanguage || knownSkills.has(normalizedLanguage) || knownSuggestionKeys.has(sourceKey)) continue;

      knownSkills.add(normalizedLanguage);
      knownSuggestionKeys.add(sourceKey);
      suggestions.push({
        language: language.trim(),
        repoFullName: repository.repoFullName,
        evidenceUrl: repository.htmlUrl,
        createdAt: repository.createdAt,
        sourceKey,
      });
    }
  }

  return suggestions;
}
