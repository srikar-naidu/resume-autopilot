"use client";

import { deleteAccountAction } from "@/app/actions/settings";
import { Button } from "@/components/ui/button";

export function DeleteAccountButton() {
  return (
    <form
      action={deleteAccountAction}
      onSubmit={(e) => {
        if (!confirm("Delete all career data, files, and tokens for this account?")) e.preventDefault();
      }}
    >
      <Button type="submit" variant="danger">
        Delete my data
      </Button>
    </form>
  );
}
