import { describe, expect, it } from "vitest";
import { findGithubSkillSuggestions, githubSkillSourceKey } from "@/lib/github/skill-suggestions";

const since = new Date("2026-12-01T00:00:00.000Z");
const repositories = [
  {
    repoFullName: "person/new-project",
    htmlUrl: "https://github.com/person/new-project",
    createdAt: "2026-12-05T00:00:00.000Z",
    languages: ["Rust", "TypeScript"],
  },
  {
    repoFullName: "person/older-project",
    htmlUrl: "https://github.com/person/older-project",
    createdAt: "2026-11-20T00:00:00.000Z",
    languages: ["Python"],
  },
  {
    repoFullName: "person/another-new-project",
    htmlUrl: "https://github.com/person/another-new-project",
    createdAt: "2026-12-08T00:00:00.000Z",
    languages: ["rust"],
  },
];

describe("GitHub skill suggestions", () => {
  it("only suggests unclaimed languages in newly created repositories", () => {
    const suggestions = findGithubSkillSuggestions(repositories, since, ["typescript"], []);

    expect(suggestions.map(({ language, repoFullName }) => [language, repoFullName])).toEqual([
      ["Rust", "person/new-project"],
    ]);
  });

  it("does not re-suggest dismissed or previously suggested languages", () => {
    const suggestions = findGithubSkillSuggestions(
      repositories,
      since,
      ["TypeScript"],
      [githubSkillSourceKey("Rust")],
    );

    expect(suggestions).toEqual([]);
  });
});
