"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Eye,
  Github,
  Inbox,
  LayoutDashboard,
  PenLine,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/github", label: "GitHub", icon: Github },
  { href: "/app/inbox", label: "Inbox", icon: Inbox },
  { href: "/app/editor", label: "Resume editor", icon: PenLine },
  { href: "/app/preview", label: "Preview", icon: Eye },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function NavLinks({
  inboxCount,
  orientation = "desktop",
}: {
  inboxCount: number;
  orientation?: "desktop" | "mobile";
}) {
  const pathname = usePathname();
  const desktop = orientation === "desktop";

  return (
    <nav
      aria-label="Primary"
      className={cn(
        desktop
          ? "hidden items-center gap-1.5 rounded-full border border-border bg-surface/50 p-2 backdrop-blur-xl xl:flex"
          : "flex items-center gap-2 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] xl:hidden",
      )}
    >
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/app" ? pathname === "/app" : Boolean(pathname?.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "group relative flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/55 focus-visible:ring-offset-2 focus-visible:ring-offset-bg",
              active
                ? "bg-accent text-accent-ink shadow-[0_10px_28px_-12px_var(--accent)]"
                : "text-muted hover:bg-surface-2 hover:text-text",
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0 transition-colors",
                active ? "text-accent-ink" : "text-muted group-hover:text-text",
              )}
            />
            <span className="whitespace-nowrap">{label}</span>
            {href === "/app/inbox" && inboxCount > 0 ? (
              <span
                className={cn(
                  "ml-0.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-semibold tabular-nums",
                  active ? "bg-accent-ink/15 text-accent-ink" : "bg-accent/15 text-accent",
                )}
              >
                {inboxCount}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
