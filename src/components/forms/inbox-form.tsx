"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveInboxAction } from "@/app/actions/inbox";
import { createManualEntityAction } from "@/app/actions/career";
import { Button } from "@/components/ui/button";
import { Textarea, Input, Label } from "@/components/ui/input";
import type { EntityType } from "@prisma/client";

export function InboxActions({
  id,
  githubSkillSuggestion = false,
}: {
  id: string;
  githubSkillSuggestion?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [resolving, setResolving] = useState<"approved" | "rejected" | "deferred" | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resolve(status: "approved" | "rejected" | "deferred") {
    start(async () => {
      setResolving(status);
      setError(null);
      try {
        const result = await resolveInboxAction(id, status);
        if (result && "redirectTo" in result) router.push(result.redirectTo);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not update this inbox item.");
      } finally {
        setResolving(null);
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => resolve("approved")}>
          {pending && resolving === "approved" && githubSkillSuggestion
            ? "Adding…"
            : githubSkillSuggestion
              ? "Add skill to résumé"
              : "Accept"}
        </Button>
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => resolve("deferred")}>
          {githubSkillSuggestion ? "Decide later" : "Save for later"}
        </Button>
        <Button size="sm" variant="danger" disabled={pending} onClick={() => resolve("rejected")}>
          {githubSkillSuggestion ? "Not my skill" : "Reject"}
        </Button>
      </div>
      {error ? <p className="mt-2 text-sm text-danger">{error}</p> : null}
    </>
  );
}

export function ManualEntityForm() {
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        start(async () => {
          await createManualEntityAction({
            type: form.get("type") as EntityType,
            title: String(form.get("title") || ""),
            description: String(form.get("description") || ""),
            organization: String(form.get("organization") || ""),
            evidenceUrl: String(form.get("evidenceUrl") || ""),
          });
          e.currentTarget.reset();
        });
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="type">Type</Label>
        <select
          id="type"
          name="type"
          className="h-9 w-full rounded-md border border-border bg-surface px-2 text-sm"
          defaultValue="PROJECT"
        >
          {["PROJECT", "SKILL", "CERTIFICATION", "ACHIEVEMENT", "EXPERIENCE", "LEADERSHIP", "COURSE"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="title">Title</Label>
        <Input id="title" name="title" required />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="description">Description (facts only)</Label>
        <Textarea id="description" name="description" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="organization">Organization</Label>
        <Input id="organization" name="organization" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="evidenceUrl">Evidence URL</Label>
        <Input id="evidenceUrl" name="evidenceUrl" />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          Add to career record
        </Button>
      </div>
    </form>
  );
}
