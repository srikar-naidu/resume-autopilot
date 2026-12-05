"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmExtractionAction, uploadResumeAction, type ExtractionState } from "@/app/actions/resume";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { DraftEntity, ParseResult } from "@/lib/parse/text-extract";

export function UploadReview() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<ExtractionState | null>(null);
  const [profile, setProfile] = useState<ParseResult["profile"] | null>(null);
  const [entities, setEntities] = useState<DraftEntity[]>([]);

  function onFile(file: File) {
    const data = new FormData();
    data.set("file", file);
    setError(null);
    start(async () => {
      try {
        const result = await uploadResumeAction(data);
        setState(result);
        setProfile(result.parsed.profile);
        setEntities(result.parsed.entities);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      }
    });
  }

  function confirm() {
    if (!profile) return;
    start(async () => {
      await confirmExtractionAction({ profile, entities });
      router.push("/app");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface px-4 py-10 text-center">
        <p className="text-sm font-medium">Drop PDF or DOCX, or click to browse</p>
        <p className="mt-1 text-xs text-muted">Maximum 8 MB. The file is stored privately for your account.</p>
        <input
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onFile(file);
          }}
        />
      </label>
      {pending ? <p className="text-sm text-muted">Working…</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}

      {state && profile ? (
        <div className="space-y-4">
          {state.limitations.length ? (
            <div className="rounded-md border border-warning/30 bg-warning/10 p-3 text-sm">
              Template reconstruction notes: {state.limitations.join(", ")}. This is not a silent switch to a generic
              design.
            </div>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            {Object.entries(profile).map(([key, value]) => (
              <div key={key} className="space-y-1">
                <Label htmlFor={key}>{key}</Label>
                <Input
                  id={key}
                  value={value}
                  onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Extracted entities</p>
            {entities.map((entity, index) => (
              <div key={`${entity.type}-${index}`} className="rounded-lg border border-border p-3">
                <div className="mb-2 flex items-center gap-2">
                  <Badge>{entity.type}</Badge>
                </div>
                <Input
                  className="mb-2"
                  value={entity.title}
                  onChange={(e) => {
                    const next = [...entities];
                    next[index] = { ...entity, title: e.target.value };
                    setEntities(next);
                  }}
                />
                <Textarea
                  value={entity.description}
                  onChange={(e) => {
                    const next = [...entities];
                    next[index] = { ...entity, description: e.target.value };
                    setEntities(next);
                  }}
                />
              </div>
            ))}
          </div>
          <Button type="button" onClick={confirm} disabled={pending}>
            Confirm career record
          </Button>
        </div>
      ) : null}
    </div>
  );
}
