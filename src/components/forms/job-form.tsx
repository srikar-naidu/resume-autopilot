"use client";

import { useState, useTransition } from "react";
import { tailorResumeAction } from "@/app/actions/job";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";

export function JobForm() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          const r = await tailorResumeAction(String(data.get("description") || ""), String(data.get("title") || ""));
          setResult(
            `Created job-specific version. Matched existing skills/keywords: ${r.matched.join(", ") || "none"}. Ignored JD terms not in your record: ${r.ignoredKeywords.slice(0, 12).join(", ") || "none"}. ATS ${r.atsScore}/100.`,
          );
        });
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="title">Role title</Label>
        <Input id="title" name="title" placeholder="Software Engineer intern" />
      </div>
      <div className="space-y-1">
        <Label htmlFor="description">Job description</Label>
        <Textarea id="description" name="description" required className="min-h-[180px]" />
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Tailoring…" : "Generate tailored one-page resume"}
      </Button>
      {result ? <p className="text-sm text-muted">{result}</p> : null}
    </form>
  );
}
