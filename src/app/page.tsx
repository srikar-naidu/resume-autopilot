import Link from "next/link";
import {
  ArrowRight,
  Eye,
  Github,
  PenLine,
  Ruler,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
  Wand2,
} from "lucide-react";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: Upload,
    title: "Upload once",
    body: "Drop a PDF or DOCX. Every field is yours to approve before it joins your career record.",
  },
  {
    icon: Ruler,
    title: "Your template, untouched",
    body: "Section order, type scale and margins are stored as a reusable profile — never thrown away.",
  },
  {
    icon: Github,
    title: "Receipts, not vibes",
    body: "Merged pull requests are counted separately from contribution graphs, grouped by organization.",
  },
  {
    icon: Wand2,
    title: "Facts only",
    body: "Bullets get ranked and sharpened — the engine never invents metrics or rewrites your name.",
  },
  {
    icon: ShieldCheck,
    title: "One page, no exceptions",
    body: "Export locks unless the generated PDF is exactly one selectable page.",
  },
  {
    icon: PenLine,
    title: "Add by hand",
    body: "Describe a win in plain language and it lands in the right section of your résumé.",
  },
];

const STEPS = [
  ["01", "Build the record", "Upload a résumé and approve every extracted entity."],
  ["02", "Gather proof", "Sync merged PRs and log wins straight from plain language."],
  ["03", "Ship one page", "Rank, sharpen, and export a verified single-page PDF."],
];

const CHIPS = [
  { icon: ShieldCheck, label: "One page, enforced", tone: "accent" as const },
  { icon: Github, label: "GitHub receipts", tone: "verify" as const },
  { icon: Ruler, label: "Original layout, intact", tone: "accent" as const },
];

const CHIP_TONES = {
  accent: "border-accent/25 bg-accent/10 text-accent",
  verify: "border-verify/30 bg-verify/10 text-verify",
} as const;

function ProductPreview() {
  return (
    <aside className="animate-fade-up relative mx-auto w-full max-w-md lg:max-w-none">
      <div className="glass-strong relative rounded-4xl p-3 shadow-[var(--shadow-soft)]">
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex items-center gap-1.5" aria-hidden>
            <span className="h-3 w-3 rounded-full bg-danger/60" />
            <span className="h-3 w-3 rounded-full bg-warning/60" />
            <span className="h-3 w-3 rounded-full bg-success/60" />
          </div>
          <Badge tone="success" dot>
            1 page · ATS 88
          </Badge>
        </div>

        <div className="rounded-3xl bg-[#f4f1f6] p-6 shadow-[inset_0_1px_2px_rgba(0,0,0,0.12)]">
          <div className="h-3.5 w-2/5 rounded-full bg-[#241f2b]" />
          <div className="mt-2 h-2 w-1/4 rounded-full bg-[#a99fb2]" />
          <div className="mt-6 h-2 w-1/3 rounded-full bg-[#d485fc]" />
          <div className="mt-3 space-y-2">
            <div className="h-1.5 w-[94%] rounded-full bg-[#cfc7d6]" />
            <div className="h-1.5 w-[88%] rounded-full bg-[#cfc7d6]" />
            <div className="h-1.5 w-[66%] rounded-full bg-[#cfc7d6]" />
          </div>
          <div className="mt-6 h-2 w-1/4 rounded-full bg-[#d485fc]" />
          <div className="mt-3 space-y-2">
            <div className="h-1.5 w-[90%] rounded-full bg-[#cfc7d6]" />
            <div className="h-1.5 w-[78%] rounded-full bg-[#cfc7d6]" />
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {["TypeScript", "Next.js", "Postgres"].map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-[#e2d9ec] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5a4a68]"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="absolute -bottom-6 -left-4 hidden items-center gap-3 rounded-2xl border border-verify/30 bg-bg-deep/90 px-4 py-3 shadow-[var(--shadow-soft)] backdrop-blur-xl sm:flex">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-verify/15 text-verify">
          <Github className="h-4 w-4" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-semibold">24 PRs synced</span>
          <span className="block text-[11px] text-muted">verified from GitHub</span>
        </span>
      </div>

      <div className="absolute -right-3 top-20 hidden items-center gap-2.5 rounded-2xl border border-border bg-bg-deep/90 px-4 py-3 shadow-[var(--shadow-soft)] backdrop-blur-xl lg:flex">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent/15 text-accent">
          <Ruler className="h-4 w-4" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-semibold">Layout intact</span>
          <span className="block text-[11px] text-muted">your original template</span>
        </span>
      </div>
    </aside>
  );
}

export default async function LandingPage() {
  const session = await auth();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-[0.28]" aria-hidden />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-7">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl border border-accent/25 bg-accent/12 text-accent">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">Resume Autopilot</span>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link href={session ? "/app" : "/login"}>{session ? "Back to cockpit" : "Sign in"}</Link>
        </Button>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-28">
        <section className="animate-fade-up grid items-center gap-14 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-20">
          <div>
            <Badge tone="accent" dot>
              No template mill — just your real record
            </Badge>
            <h1 className="mt-6 font-sans text-[2.5rem] font-normal leading-[1.05] tracking-tight sm:text-[3.1rem] lg:text-[3.4rem]">
              <span className="block">Upload once.</span>
              <span className="block">Stay razor&#8209;sharp.</span>
              <span className="mt-1.5 block font-accent italic text-accent">Never retype a bullet again.</span>
            </h1>
            <p className="mt-7 max-w-[60ch] text-[15px] leading-relaxed text-muted sm:text-base">
              Resume Autopilot turns your résumé into a living career record, keeps your original layout intact, syncs
              merged GitHub pull requests as proof, and generates a strictly one-page PDF — without inventing metrics or
              overwriting your name.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              {session ? (
                <>
                  <Button asChild size="lg">
                    <Link href="/app/editor">
                      Open résumé editor
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="lg">
                    <Link href="/app/preview">
                      <Eye className="h-4 w-4" />
                      Preview résumé
                    </Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild size="lg">
                    <Link href="/login">
                      <Github className="h-4 w-4" />
                      Sign in with GitHub
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="lg">
                    <Link href="#how">See how it works</Link>
                  </Button>
                </>
              )}
            </div>

            <div className="mt-12 flex flex-wrap gap-2.5">
              {CHIPS.map(({ icon: Icon, label, tone }) => (
                <span
                  key={label}
                  className={`inline-flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-[13px] font-medium backdrop-blur-md ${CHIP_TONES[tone]}`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
              ))}
            </div>
          </div>

          <ProductPreview />
        </section>

        <section className="mt-28 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 stagger">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="lift glass relative overflow-hidden rounded-4xl p-7">
              <span
                className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent"
                aria-hidden
              />
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-6 font-display text-lg font-medium">{title}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </section>

        <section id="how" className="mt-28 scroll-mt-24">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-medium tracking-tight">How it works</h2>
            <Target className="hidden h-5 w-5 text-accent sm:block" aria-hidden />
          </div>
          <div className="mt-9 grid gap-5 sm:grid-cols-3 stagger">
            {STEPS.map(([n, title, body]) => (
              <div key={n} className="rounded-4xl border border-border bg-surface/40 p-7 backdrop-blur-xl">
                <span className="font-display text-3xl font-medium text-accent/80">{n}</span>
                <p className="mt-5 text-sm font-semibold tracking-tight">{title}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative border-t border-border py-8">
        <p className="mx-auto max-w-6xl px-6 text-xs text-muted">
          Resume Autopilot · one page, zero fluff, fully verifiable
        </p>
      </footer>
    </div>
  );
}
