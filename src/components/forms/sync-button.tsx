"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { syncGithubAction } from "@/app/actions/github";
import { generateMasterAction } from "@/app/actions/resume";
import { Button } from "@/components/ui/button";

export function SyncGithubButton({ periodDays = 365 }: { periodDays?: number | null }) {
  const [pending, start] = useTransition();
  const [summary, setSummary] = useState<string | null>(null);
  const [skillSuggestions, setSkillSuggestions] = useState(0);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            setSkillSuggestions(0);
            try {
              const result = await syncGithubAction(periodDays);
              if (!result.ok) {
                setError(result.message);
                return;
              }
              const s = result.summary;
              setSummary(
                `GitHub sync completed: ${s.newMergedPrs} new merged PRs across ${s.organizationsTouched} organizations.${s.usedMock ? " (simulated data)" : ""}${s.truncated ? " Results truncated by GitHub search limits." : ""}`,
              );
              setSkillSuggestions(s.skillSuggestionsCreated + s.skillSuggestionsUpdated);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Sync failed");
            }
          })
        }
      >
        {pending ? "Syncing…" : "Sync GitHub"}
      </Button>
      {summary ? <p className="text-sm text-success">{summary}</p> : null}
      {skillSuggestions > 0 ? (
        <p className="text-sm text-muted">
          Found {skillSuggestions} possible new {skillSuggestions === 1 ? "skill" : "skills"} to review.{" "}
          <Link className="font-medium text-accent hover:underline" href="/app/inbox">
            Review in inbox
          </Link>
        </p>
      ) : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function SyncAndUpdateButton() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [skillSuggestions, setSkillSuggestions] = useState(0);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            setSkillSuggestions(0);
            try {
              const sync = await syncGithubAction(365);
              if (!sync.ok) {
                setError(sync.message);
                return;
              }
              setSkillSuggestions(
                sync.summary.skillSuggestionsCreated + sync.summary.skillSuggestionsUpdated,
              );
              const gen = await generateMasterAction();
              setMessage(
                `Created version ${gen.number}. ATS ${gen.atsScore}/100.${gen.dropped.length ? ` Held out: ${gen.dropped.join(", ")}` : ""}`,
              );
            } catch (err) {
              setError(err instanceof Error ? err.message : "Generation failed");
            }
          })
        }
      >
        {pending ? "Working…" : "Sync & refresh résumé"}
      </Button>
      {message ? <p className="text-sm text-success">{message}</p> : null}
      {skillSuggestions > 0 ? (
        <p className="text-sm text-muted">
          GitHub found {skillSuggestions} possible {skillSuggestions === 1 ? "skill" : "skills"}.{" "}
          <Link className="font-medium text-accent hover:underline" href="/app/inbox">
            Review them in inbox
          </Link>
        </p>
      ) : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function GenerateButton() {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            try {
              const gen = await generateMasterAction();
              setMessage(`Version ${gen.number} · ATS ${gen.atsScore}/100`);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Failed");
            }
          })
        }
      >
        {pending ? "Generating…" : "Generate one-pager"}
      </Button>
      {message ? <p className="text-sm text-success">{message}</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}
