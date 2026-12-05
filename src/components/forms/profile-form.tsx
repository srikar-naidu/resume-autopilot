"use client";

import { useTransition } from "react";
import { updateProfileAction } from "@/app/actions/career";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import type { CareerProfile } from "@prisma/client";

const FIELDS = [
  "fullName",
  "email",
  "phone",
  "location",
  "website",
  "linkedin",
  "github",
  "college",
  "degree",
  "graduationYear",
  "targetRole",
] as const;

export function ProfileForm({ profile }: { profile: CareerProfile }) {
  const [pending, start] = useTransition();
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const fields: Record<string, string> = {};
        for (const key of FIELDS) fields[key] = String(data.get(key) || "");
        start(() => updateProfileAction(fields));
      }}
    >
      {FIELDS.map((key) => (
        <div key={key} className="space-y-1">
          <Label htmlFor={key}>{key}</Label>
          <Input id={key} name={key} defaultValue={profile[key] ?? ""} />
        </div>
      ))}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          Save fixed profile
        </Button>
      </div>
    </form>
  );
}
