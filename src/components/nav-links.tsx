"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Eye,
  FileText,
  Gauge,
  Github,
  History,
  Inbox,
  LayoutDashboard,
  PenLine,
  Settings,
  Target,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/career", label: "Career record", icon: FileText },
  { href: "/app/github", label: "GitHub", icon: Github },
  { href: "/app/inbox", label: "Inbox", icon: Inbox },
  { href: "/app/editor", label: "Resume editor", icon: PenLine },
  { href: "/app/preview", label: "Preview", icon: Eye },
  { href: "/app/ats", label: "ATS quality", icon: Gauge },
  { href: "/app/history", label: "History", icon: History },
  { href: "/app/jobs", label: "Job tailoring", icon: Target },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function NavLinks({
  inboxCount,
  orientation = "vertical",
}: {
  inboxCount: number;
  orientation?: "vertical" | "horizontal";
}) {
  const pathname = usePathname();
  const horizontal = orientation === "horizontal";

  return (
    <nav className={cn(horizontal ? "flex items-center gap-1.5 overflow-x-auto px-4 py-2" : "flex flex-col gap-1 p-3")}>
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/app" ? pathname === "/app" : Boolean(pathname?.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl text-sm transition-colors duration-200",
              horizontal ? "shrink-0 px-3 py-2" : "px-3 py-2",
              active ? "bg-accent/12 text-text" : "text-muted hover:bg-surface-2 hover:text-text",
            )}
          >
            {active && !horizontal ? (
              <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-accent" aria-hidden />
            ) : null}
            <Icon
              className={cn("h-4 w-4 shrink-0 transition-colors", active ? "text-accent" : "text-muted group-hover:text-text")}
            />
            <span className="flex-1 whitespace-nowrap font-medium">{label}</span>
            {href === "/app/inbox" && inboxCount > 0 ? (
              <Badge tone="accent" className={cn(horizontal && "ml-0.5")}>
                {inboxCount}
              </Badge>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
