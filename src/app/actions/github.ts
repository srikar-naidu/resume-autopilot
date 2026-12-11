"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { runGithubSync } from "@/lib/github/sync";

type GithubSyncSummary = Awaited<ReturnType<typeof runGithubSync>>;

export type GithubSyncResult =
  | { ok: true; summary: GithubSyncSummary }
  | { ok: false; status: "reauth_required" | "rate_limited" | "failed"; message: string };

export async function syncGithubAction(periodDays: number | null = 365): Promise<GithubSyncResult> {
  const user = await requireUser();
  try {
    const summary = await runGithubSync(user.id, periodDays);
    revalidatePath("/app");
    revalidatePath("/app/inbox");
    return { ok: true, summary };
  } catch (err) {
    const code = (err as { code?: string }).code;
    const status =
      code === "rate_limited" ? "rate_limited" : code === "reauth_required" ? "reauth_required" : "failed";
    return { ok: false, status, message: err instanceof Error ? err.message : "GitHub sync failed." };
  }
}
