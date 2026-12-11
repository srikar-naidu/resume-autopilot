import { describe, expect, it } from "vitest";
import {
  collectGithubSkillSuggestions,
  classifyGithubSkillCategory,
  filterInboxItemsNotAlreadyOnResume,
  filterGithubSkillsNotInResume,
  findStaleGithubSkillSuggestionIds,
  githubSkillSourceKey,
  normalizeSkillName,
} from "@/lib/github/skill-suggestions";

const repositories = [
  {
    repoFullName: "person/project-one",
    htmlUrl: "https://github.com/person/project-one",
    languages: ["JavaScript", "TypeScript"],
    topics: ["reactjs", "next.js", "portfolio"],
  },
  {
    repoFullName: "person/project-two",
    htmlUrl: "https://github.com/person/project-two",
    languages: ["JavaScript"],
    topics: ["React.js", "node-js"],
  },
];

describe("GitHub skill suggestions", () => {
  it("normalizes case, punctuation, and common technology aliases", () => {
    expect(normalizeSkillName("React")).toBe("react");
    expect(normalizeSkillName("React JS")).toBe("react");
    expect(normalizeSkillName("React.js")).toBe("react");
    expect(normalizeSkillName("React Native")).toBe("reactnative");
    expect(normalizeSkillName("Node JS")).toBe("nodejs");
    expect(normalizeSkillName("Node.js")).toBe("nodejs");
    expect(normalizeSkillName("Type Script")).toBe("typescript");
    expect(normalizeSkillName(".NET")).toBe("dotnet");
  });

  it("classifies detected skills into résumé sections", () => {
    expect(classifyGithubSkillCategory("Python", "language")).toBe("Languages");
    expect(classifyGithubSkillCategory("React.js")).toBe("Frameworks");
    expect(classifyGithubSkillCategory("large-language-models")).toBe("LLM & GenAI");
    expect(classifyGithubSkillCategory("LangChain")).toBe("LLM & GenAI");
    expect(classifyGithubSkillCategory("retrieval-augmented-generation")).toBe("RAG techniques");
    expect(classifyGithubSkillCategory("PostgreSQL")).toBe("Databases");
  });

  it("groups signals across all repositories into one canonical skill with all evidence", () => {
    const suggestions = collectGithubSkillSuggestions(repositories);
    const react = suggestions.find((suggestion) => suggestion.name === "React");
    const javascript = suggestions.find((suggestion) => suggestion.name === "JavaScript");
    const next = suggestions.find((suggestion) => suggestion.name === "Next.js");

    expect(react?.repositories.map((repository) => repository.repoFullName)).toEqual([
      "person/project-one",
      "person/project-two",
    ]);
    expect(react?.aliases).toEqual(["React.js", "reactjs"]);
    expect(javascript?.repositories).toHaveLength(2);
    expect(next?.sourceKey).toBe(githubSkillSourceKey("Next"));
  });

  it("does not suggest a skill already represented by a spelling variant in the resume", () => {
    const suggestions = filterGithubSkillsNotInResume(collectGithubSkillSuggestions(repositories), ["React.js"]);

    expect(suggestions.some((suggestion) => suggestion.name === "React")).toBe(false);
  });

  it("matches skills extracted from categorized resume lines", () => {
    const suggestions = collectGithubSkillSuggestions([
      ...repositories,
      {
        repoFullName: "person/python-project",
        htmlUrl: "https://github.com/person/python-project",
        languages: ["Python"],
        topics: [],
      },
    ]);
    const filtered = filterGithubSkillsNotInResume(suggestions, ["Languages: Python", "Frameworks: React"]);

    expect(filtered.some((suggestion) => suggestion.name === "Python")).toBe(false);
    expect(filtered.some((suggestion) => suggestion.name === "React")).toBe(false);
  });

  it("hides existing resume skills from the inbox immediately", () => {
    const visibleItems = filterInboxItemsNotAlreadyOnResume(
      [
        { entityType: "SKILL", title: "Python" },
        { entityType: "SKILL", title: "Rust" },
        { entityType: "ACHIEVEMENT", title: "Python award" },
      ],
      ["Languages: Python"],
    );

    expect(visibleItems.map((item) => item.title)).toEqual(["Rust", "Python award"]);
  });

  it("clears unreviewed GitHub skills no longer present in the eligible repositories", () => {
    const suggestions = collectGithubSkillSuggestions(repositories);
    const staleIds = findStaleGithubSkillSuggestionIds(
      [
        { id: "fork-only", title: "Rust", source: "github", status: "pending" },
        { id: "deferred-fork-only", title: "Kotlin", source: "github", status: "deferred" },
        { id: "still-present", title: "React JS", source: "github", status: "pending" },
        { id: "already-reviewed", title: "Rust", source: "github", status: "rejected" },
        { id: "other-source", title: "Rust", source: "ai_suggestion", status: "pending" },
      ],
      suggestions,
    );

    expect(staleIds).toEqual(["fork-only", "deferred-fork-only"]);
  });
});
