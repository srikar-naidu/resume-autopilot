import Link from "next/link";
import { ArrowRight, Github, PenLine, Ruler, ShieldCheck, Sparkles, Target, Upload, Wand2 } from "lucide-react";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: Upload,
    title: "Upload once",
    body: "PDF or DOCX. Every extracted field is reviewed by you before it becomes part of the career record.",
  },
  {
    icon: Ruler,
    title: "Original template preserved",
    body: "Section order, type scale and margins are stored as a reusable profile instead of being thrown away.",
  },
  {
    icon: Github,
    title: "Evidence-backed GitHub",
    body: "Merged pull requests are counted separately from contribution-graph totals, with organisation grouping.",
  },
  {
    icon: Wand2,
    title: "Fact-only rewriting",
    body: "Bullets are ranked and tightened, but the engine will not invent metrics or overwrite your name.",
  },
  {
    icon: ShieldCheck,
    title: "One page, enforced",
    body: "Export is blocked unless the generated PDF is exactly one selectable page.",
  },
  {
    icon: PenLine,
    title: "Add by hand",
    body: "Type an achievement in plain language and it is overlaid into the right section of your resume.",
  },
];

const STEPS = [
  ["01", "Build the record", "Upload a resume and confirm the extracted entities."],
  ["02", "Gather evidence", "Sync merged PRs and log achievements from natural language."],
  ["03", "Generate one page", "Rank, rewrite, and export a verified single-page PDF."],
];

export default async function LandingPage() {
  const session = await auth();

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-[0.3]" aria-hidden />
      <div
        className="pointer-events-none absolute -top-44 left-1/2 h-[38rem] w-[38rem] -translate-x-1/2 rounded-full bg-accent/12 blur-[130px] animate-float"
        aria-hidden
      />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-2xl border border-accent/25 bg-accent/12 text-accent">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">Resume Autopilot</span>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link href={session ? "/app" : "/login"}>{session ? "Open app" : "Sign in"}</Link>
        </Button>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-24">
        <section className="animate-fade-up pt-14">
          <Badge tone="accent" dot>
            Career record, not a template mill
          </Badge>
          <h1 className="mt-6 max-w-4xl font-display text-[2.6rem] font-medium leading-[1.04] tracking-tight sm:text-[4.4rem]">
            Upload your résumé once, <span className="italic text-accent">keep it current</span> without rewriting the
            document.
          </h1>
          <p className="mt-7 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
            Resume Autopilot extracts a structured career record, preserves your original layout, syncs merged GitHub
            pull requests as evidence, and generates a strictly one-page PDF — without inventing metrics or overwriting
            your name.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href={session ? "/app" : "/login"}>
                {session ? "Open dashboard" : "Get started"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/login">Sign in with GitHub</Link>
            </Button>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs uppercase tracking-[0.16em] text-muted">
            <span>One page · enforced</span>
            <span className="hidden h-1 w-1 rounded-full bg-border-strong sm:block" aria-hidden />
            <span>GitHub-backed evidence</span>
            <span className="hidden h-1 w-1 rounded-full bg-border-strong sm:block" aria-hidden />
            <span>Original layout preserved</span>
          </div>
        </section>

        <section className="mt-24 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="lift glass relative overflow-hidden rounded-3xl p-6">
              <span
                className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-accent/40 to-transparent"
                aria-hidden
              />
              <span className="grid h-10 w-10 place-items-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-5 font-display text-lg font-medium">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </section>

        <section className="mt-24">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-medium tracking-tight">How it works</h2>
            <Target className="hidden h-5 w-5 text-accent sm:block" aria-hidden />
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3 stagger">
            {STEPS.map(([n, title, body]) => (
              <div key={n} className="rounded-3xl border border-border bg-surface/40 p-6 backdrop-blur-xl">
                <span className="font-display text-3xl font-medium text-accent/80">{n}</span>
                <p className="mt-4 text-sm font-semibold tracking-tight">{title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative border-t border-border py-7">
        <p className="mx-auto max-w-6xl px-6 text-xs text-muted">
          Resume Autopilot · one-page resume generation from a verifiable career record
        </p>
      </footer>
    </div>
  );
}
