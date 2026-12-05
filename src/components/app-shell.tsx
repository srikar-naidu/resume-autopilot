import Link from "next/link";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const NAV = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/career", label: "Career record" },
  { href: "/app/github", label: "GitHub" },
  { href: "/app/inbox", label: "Inbox" },
  { href: "/app/editor", label: "Resume editor" },
  { href: "/app/preview", label: "Preview" },
  { href: "/app/ats", label: "ATS quality" },
  { href: "/app/history", label: "History" },
  { href: "/app/jobs", label: "Job tailoring" },
  { href: "/app/settings", label: "Settings" },
];

export function AppShell({
  children,
  inboxCount,
  devMode,
  email,
}: {
  children: React.ReactNode;
  inboxCount: number;
  devMode: boolean;
  email?: string | null;
}) {
  return (
    <div className="min-h-screen bg-bg text-text">
      <div className="flex min-h-screen">
        <aside className="hidden w-[220px] shrink-0 border-r border-border bg-surface md:block">
          <div className="border-b border-border px-4 py-4">
            <p className="text-sm font-semibold tracking-tight">Resume Autopilot</p>
            <p className="text-xs text-muted">Career record → one page</p>
          </div>
          <nav className="flex flex-col gap-0.5 p-2">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2 text-sm text-text hover:bg-bg"
              >
                <span className="flex items-center justify-between">
                  {item.label}
                  {item.href === "/app/inbox" && inboxCount > 0 ? (
                    <Badge tone="warning">{inboxCount}</Badge>
                  ) : null}
                </span>
              </Link>
            ))}
          </nav>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-border bg-surface px-4 py-3">
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted md:hidden">Resume Autopilot</p>
              {devMode ? <Badge tone="warning">Development mode</Badge> : null}
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden text-xs text-muted sm:inline">{email}</span>
              <form action={signOutAction}>
                <Button variant="secondary" size="sm" type="submit">
                  Sign out
                </Button>
              </form>
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
