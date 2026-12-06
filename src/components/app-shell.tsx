import Link from "next/link";
import { LogOut, Sparkles } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NavLinks } from "@/components/nav-links";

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
    <div className="relative flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-[250px] shrink-0 flex-col border-r border-border bg-surface/45 backdrop-blur-2xl md:flex">
        <Link href="/" className="flex items-center gap-2.5 border-b border-border px-5 py-4">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/25 bg-accent/12 text-accent">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold tracking-tight">Resume Autopilot</span>
            <span className="block text-[11px] text-muted">career record → one page</span>
          </span>
        </Link>
        <div className="flex-1 overflow-y-auto">
          <NavLinks inboxCount={inboxCount} />
        </div>
        <div className="border-t border-border px-4 py-3">
          <p className="truncate text-[11px] text-muted">{email ?? "Signed in"}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-bg/70 backdrop-blur-2xl">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-7 w-7 place-items-center rounded-md border border-accent/25 bg-accent/12 text-accent md:hidden">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="text-sm font-semibold tracking-tight md:hidden">Resume Autopilot</span>
              {devMode ? (
                <Badge tone="warning" dot className="hidden sm:inline-flex">
                  Development mode
                </Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden max-w-[220px] truncate text-xs text-muted sm:inline">{email}</span>
              <form action={signOutAction}>
                <Button variant="secondary" size="sm" type="submit">
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </form>
            </div>
          </div>
          <div className="border-t border-border md:hidden">
            <NavLinks inboxCount={inboxCount} orientation="horizontal" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-7 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
