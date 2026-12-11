import { afterEach, describe, expect, it, vi } from "vitest";
import { liveGithubClient } from "@/lib/github/client";

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("live GitHub repository scan", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("paginates all public owned repositories and collects language and topic signals", async () => {
    const repositories = Array.from({ length: 101 }, (_, index) => ({
      full_name: `dev/project-${index}`,
      html_url: `https://github.com/dev/project-${index}`,
      fork: index === 50,
      topics: index === 100 ? ["react.js"] : [],
    }));
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname === "/user") return jsonResponse({ login: "dev", id: 1 });
      if (url.pathname === "/search/issues") return jsonResponse({ items: [], total_count: 0 });
      if (url.pathname === "/graphql") {
        return jsonResponse({
          data: { viewer: { contributionsCollection: { contributionCalendar: { totalContributions: 42 } } } },
        });
      }
      if (url.pathname === "/users/dev/repos") {
        return jsonResponse(url.searchParams.get("page") === "1" ? repositories.slice(0, 100) : repositories.slice(100));
      }
      if (url.pathname.endsWith("/languages")) return jsonResponse({ JavaScript: 100, TypeScript: 50 });
      return new Response("Not found", { status: 404 });
    });
    vi.stubGlobal("fetch", mockFetch);

    const snapshot = await liveGithubClient.fetchSnapshot({ periodDays: null, token: "test-token" });
    const requestUrls = mockFetch.mock.calls.map(([input]) => new URL(String(input)));

    expect(snapshot.repositorySkills).toHaveLength(100);
    expect(snapshot.repositorySkills[99]).toEqual({
      repoFullName: "dev/project-100",
      htmlUrl: "https://github.com/dev/project-100",
      languages: ["JavaScript", "TypeScript"],
      topics: ["react.js"],
    });
    expect(requestUrls.some((url) => url.pathname === "/repos/dev/project-50/languages")).toBe(false);
    expect(requestUrls.filter((url) => url.pathname === "/users/dev/repos").map((url) => url.searchParams.get("page"))).toEqual([
      "1",
      "2",
    ]);
  });
});
