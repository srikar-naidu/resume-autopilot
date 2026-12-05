"use client";

import { useTransition } from "react";
import { deleteEntityAction, updateEntityAction } from "@/app/actions/career";
import { Button } from "@/components/ui/button";

export function EntityToggle({ id, includeInResume }: { id: string; includeInResume: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="secondary"
      disabled={pending}
      onClick={() => start(() => updateEntityAction(id, { includeInResume: !includeInResume }))}
    >
      {includeInResume ? "On resume" : "Excluded"}
    </Button>
  );
}

export function EntityDelete({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <Button size="sm" variant="danger" disabled={pending} onClick={() => start(() => deleteEntityAction(id))}>
      Delete
    </Button>
  );
}
