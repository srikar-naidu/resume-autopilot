"use client";

import { useState, useTransition } from "react";
import { syncGithubAction } from "@/app/actions/github";
import { generateMasterAction } from "@/app/actions/resume";
import { Button } from "@/components/ui/button";

export function SyncGithubButton({ periodDays = 365 }: { periodDays?: number | null }) {
  const [pending, start] = useTransition();
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            setError(null);
            try {
              const result = await syncGithubAction(periodDays);
              if (!result.ok) {
                setError(result.message);
                return;
              }
              const s = result.summary;
              setSummary(
                `GitHub sync completed: ${s.newMergedPrs} new merged PRs. ${s.organizationsTouched} organizations updated. ${s.newRepositories} new repositories. ${s.achievementsSuggested} achievements suggested.${s.usedMock ? " (simulated data)" : ""}${s.truncated ? " Results truncated by GitHub search limits." : ""}`,
              );
            } catch (err) {
              setError(err instanceof Error ? err.message : "Sync failed");
            }
          })
        }
      >
        {pending ? "Syncing…" : "Sync GitHub"}
      </Button>
      {summary ? <p className="text-sm text-success">{summary}</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

export function SyncAndUpdateButton() {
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
            setError(null);
            try {
              await syncGithubAction(365);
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
        {pending ? "Working…" : "Sync and Update Resume"}
      </Button>
      {message ? <p className="text-sm text-success">{message}</p> : null}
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
        {pending ? "Generating…" : "Generate one-page resume"}
      </Button>
      {message ? <p className="text-sm text-success">{message}</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}
