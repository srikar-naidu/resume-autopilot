"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { runGithubSync } from "@/lib/github/sync";

export async function syncGithubAction(periodDays: number | null = 365) {
  const user = await requireUser();
  const summary = await runGithubSync(user.id, periodDays);
  revalidatePath("/app");
  return summary;
}
