import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/app-shell";
import { filterInboxItemsNotAlreadyOnResume } from "@/lib/github/skill-suggestions";
import { isDevelopmentAuthEnabled } from "@/lib/auth-mode";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [pendingItems, resumeSkills] = await Promise.all([
    prisma.inboxItem.findMany({
      where: { userId: user.id, status: "pending" },
      select: { entityType: true, title: true },
    }),
    prisma.careerEntity.findMany({
      where: { userId: user.id, type: "SKILL", approvalStatus: "approved", includeInResume: true },
      select: { title: true },
    }),
  ]);
  const inboxCount = filterInboxItemsNotAlreadyOnResume(
    pendingItems,
    resumeSkills.map((skill) => skill.title),
  ).length;
  return (
    <AppShell inboxCount={inboxCount} devMode={isDevelopmentAuthEnabled()} email={user.email}>
      {children}
    </AppShell>
  );
}
