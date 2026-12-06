import Link from "next/link";
import { ArrowRight, Github, Ruler, ShieldCheck, Sparkles, Target, Upload, Wand2 } from "lucide-react";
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
    icon: Target,
    title: "Tailor per job",
    body: "Paste a job description to produce a tailored version that never mutates your master resume.",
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
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-[0.35]" aria-hidden />
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full bg-accent/12 blur-[120px] animate-float"
        aria-hidden
      />

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/25 bg-accent/12 text-accent">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">Resume Autopilot</span>
        </div>
        <Button asChild variant="secondary" size="sm">
          <Link href={session ? "/app" : "/login"}>{session ? "Open app" : "Sign in"}</Link>
        </Button>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-24">
        <section className="animate-fade-up pt-16">
          <Badge tone="accent" dot>
            Career record, not a template mill
          </Badge>
          <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            <span className="grad-text">Upload your resume once.</span>
            <br />
            Keep it current without rewriting the document.
          </h1>
          <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">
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
        </section>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="lift glass rounded-2xl p-5">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                <Icon className="h-4 w-4" />
              </span>
              <p className="mt-4 text-sm font-semibold tracking-tight">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
            </div>
          ))}
        </section>

        <section className="mt-20">
          <h2 className="text-lg font-semibold tracking-tight">How it works</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3 stagger">
            {STEPS.map(([n, title, body]) => (
              <div key={n} className="rounded-2xl border border-border bg-surface/40 p-5 backdrop-blur-xl">
                <span className="font-mono text-xs text-accent">{n}</span>
                <p className="mt-3 text-sm font-semibold tracking-tight">{title}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative border-t border-border py-6">
        <p className="mx-auto max-w-6xl px-6 text-xs text-muted">
          Resume Autopilot · one-page resume generation from a verifiable career record
        </p>
      </footer>
    </div>
  );
}
