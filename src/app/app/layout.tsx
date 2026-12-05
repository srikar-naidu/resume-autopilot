import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { AppShell } from "@/components/app-shell";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const inboxCount = await prisma.inboxItem.count({
    where: { userId: user.id, status: "pending" },
  });
  return (
    <AppShell inboxCount={inboxCount} devMode={process.env.AUTH_DEV_MODE === "true"} email={user.email}>
      {children}
    </AppShell>
  );
}
