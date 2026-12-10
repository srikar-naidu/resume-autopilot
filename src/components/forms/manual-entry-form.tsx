"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createManualEntityAction } from "@/app/actions/career";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import type { EntityType } from "@prisma/client";

const TYPES: { value: EntityType; label: string }[] = [
  { value: "SKILL", label: "Skill — joins your Skills line" },
  { value: "PROJECT", label: "Project" },
  { value: "ACHIEVEMENT", label: "Achievement" },
  { value: "CERTIFICATION", label: "Certification" },
  { value: "EXPERIENCE", label: "Experience" },
  { value: "LEADERSHIP", label: "Leadership" },
  { value: "COURSE", label: "Course" },
];

export function ManualEntryForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const title = String(data.get("title") || "").trim();
        if (!title) return;
        start(async () => {
          try {
            await createManualEntityAction({
              type: data.get("type") as EntityType,
              title,
              description: String(data.get("description") || ""),
            });
            form.reset();
            setError(null);
            router.refresh();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not add that entry.");
          }
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="manual-type">Section</Label>
          <Select id="manual-type" name="type" defaultValue="SKILL">
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="manual-title">What to add</Label>
          <Input id="manual-title" name="title" placeholder="Rust" required />
        </div>
        <div className="space-y-1 sm:col-span-2">
          <Label htmlFor="manual-description">Details (optional)</Label>
          <Input id="manual-description" name="description" placeholder="Learned through systems programming side projects" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add to resume"}
        </Button>
        <p className="text-xs text-muted">
          Appended onto the matching section&rsquo;s line — your original layout stays exactly the same.
        </p>
      </div>
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </form>
  );
}
