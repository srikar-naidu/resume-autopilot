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
    <div className="relative min-h-screen">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-accent/30 bg-accent text-accent-ink">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="hidden leading-tight sm:block">
              <span className="block text-sm font-semibold tracking-tight">Resume Autopilot</span>
              <span className="block text-[10px] text-muted">career workspace</span>
            </span>
          </Link>

          <NavLinks inboxCount={inboxCount} orientation="desktop" />

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {devMode ? (
              <Badge tone="warning" dot className="hidden 2xl:inline-flex">
                Dev mode
              </Badge>
            ) : null}
            <span className="hidden max-w-[160px] truncate text-xs text-muted 2xl:inline">{email}</span>
            <form action={signOutAction}>
              <Button variant="secondary" size="sm" type="submit" className="rounded-xl">
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </Button>
            </form>
          </div>
        </div>
        <NavLinks inboxCount={inboxCount} orientation="mobile" />
      </header>
      <main className="mx-auto w-full max-w-[1320px] px-4 py-7 sm:px-7 sm:py-8 lg:px-10">{children}</main>
    </div>
  );
}
