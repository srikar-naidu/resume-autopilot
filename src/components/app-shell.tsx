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
    <div className="relative min-h-screen lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="hidden border-r border-border bg-bg-deep/80 px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <Link href="/" className="group flex items-center gap-3 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-accent/30 bg-accent text-accent-ink">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">Resume Autopilot</span>
        </Link>

        <div className="mt-8">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">Workspace</p>
          <NavLinks inboxCount={inboxCount} orientation="desktop" />
        </div>

        <div className="mt-auto border-t border-border pt-4">
          {devMode ? (
            <Badge tone="warning" dot className="mb-3 ml-2">
              Dev mode
            </Badge>
          ) : null}
          <div className="mb-3 max-w-full px-2 text-xs leading-relaxed text-muted">
            <span className="block text-[10px] uppercase tracking-[0.12em]">Signed in</span>
            <span className="mt-1 block truncate text-text">{email}</span>
          </div>
          <form action={signOutAction}>
            <Button variant="ghost" size="sm" type="submit" className="w-full justify-start">
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-bg/90 px-4 backdrop-blur-xl lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-accent-ink">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold">Resume Autopilot</span>
          </Link>
          <form action={signOutAction}>
            <Button variant="ghost" size="icon" type="submit" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </Button>
          </form>
        </header>
        <NavLinks inboxCount={inboxCount} orientation="mobile" />
        <main className="mx-auto w-full max-w-[1320px] px-4 py-8 sm:px-7 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
