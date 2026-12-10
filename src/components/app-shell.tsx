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
    <div className="relative flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/75 backdrop-blur-2xl">
        <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-2xl border border-accent/25 bg-accent/12 text-accent transition-colors group-hover:border-accent/50 group-hover:bg-accent/20">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="hidden leading-tight sm:block">
              <span className="block text-sm font-semibold tracking-tight">Resume Autopilot</span>
              <span className="block text-[11px] text-muted">career record → one page</span>
            </span>
          </Link>

          <NavLinks inboxCount={inboxCount} orientation="desktop" />

          <div className="flex items-center gap-2.5">
            {devMode ? (
              <Badge tone="warning" dot className="hidden lg:inline-flex">
                Development mode
              </Badge>
            ) : null}
            <span className="hidden max-w-[180px] truncate text-xs text-muted xl:inline">{email}</span>
            <form action={signOutAction}>
              <Button variant="secondary" size="sm" type="submit">
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </form>
          </div>
        </div>

        <NavLinks inboxCount={inboxCount} orientation="mobile" />
      </header>

      <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
