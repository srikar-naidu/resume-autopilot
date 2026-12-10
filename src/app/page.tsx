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
    <aside className="animate-fade-up relative mx-auto w-full max-w-lg">
      <div className="overflow-hidden rounded-xl border border-border bg-[#e8e9e3] shadow-[0_32px_80px_-35px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between border-b border-[#d1d3c9] px-5 py-3 text-[#1b1d18]">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em]">Draft / v5</span>
          <span className="rounded-full bg-[#b8f36b] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em]">1 page</span>
        </div>
        <div className="mx-5 my-5 rounded-sm bg-white px-8 py-7 text-[#181916] shadow-[0_12px_30px_rgba(27,29,24,0.12)]">
          <p className="font-serif text-[22px] font-bold tracking-tight">Srikar Naidu</p>
          <p className="mt-1 text-[8px] font-medium uppercase tracking-[0.18em] text-[#74786d]">
            Software Engineer · Bengaluru
          </p>
          <div className="mt-5 border-t border-[#cfd1c8] pt-3">
            <p className="text-[8px] font-bold uppercase tracking-[0.16em]">Experience</p>
            <div className="mt-2 flex justify-between text-[10px] font-bold">
              <span>Platform Engineer</span>
              <span className="text-[8px] font-medium">2024 — Present</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-[8px] leading-relaxed text-[#454840]">
              <li>• Reduced deployment recovery time by 38% across shared services.</li>
              <li>• Built typed GitHub evidence sync for 24 merged pull requests.</li>
              <li>• Maintained original resume layout across PDF exports.</li>
            </ul>
          </div>
          <div className="mt-5 border-t border-[#cfd1c8] pt-3">
            <p className="text-[8px] font-bold uppercase tracking-[0.16em]">Selected work</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {["Next.js", "Postgres", "TypeScript"].map((skill) => (
                <span key={skill} className="border-l-2 border-[#a4dc62] pl-2 text-[8px] font-semibold">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-muted">
        <span className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-verify" /> Layout preserved</span>
        <span className="font-mono text-[10px]">ATS 88 / 100</span>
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
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-accent-ink">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight">Resume Autopilot</span>
        </div>
        <Button asChild variant="secondary" size="sm" className="rounded-lg">
          <Link href={session ? "/app" : "/login"}>{session ? "Back to cockpit" : "Sign in"}</Link>
        </Button>
      </header>

      <main className="relative mx-auto max-w-6xl px-6 pb-28">
        <section className="animate-fade-up grid items-center gap-14 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-20">
          <div>
            <Badge tone="accent" dot>
              A working record, not a template gallery
            </Badge>
            <h1 className="mt-6 max-w-[11ch] font-sans text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.055em] sm:text-[3.6rem] lg:text-[4.15rem]">
              Keep every
              <span className="block text-accent">career win</span>
              on record.
            </h1>
            <p className="mt-7 max-w-[58ch] text-[15px] leading-7 text-muted sm:text-base">
              Upload a résumé once. Approve extracted experience, sync verified GitHub work, and generate an accurate
              one-page PDF without losing the layout you already trust.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              {session ? (
                <>
                  <Button asChild size="lg" className="rounded-lg">
                    <Link href="/app/editor">
                      Open résumé editor
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="lg" className="rounded-lg">
                    <Link href="/app/preview">
                      <Eye className="h-4 w-4" />
                      Preview résumé
                    </Link>
                  </Button>
                </>
              ) : (
                <>
                  <Button asChild size="lg" className="rounded-lg">
                    <Link href="/login">
                      <Github className="h-4 w-4" />
                      Sign in with GitHub
                    </Link>
                  </Button>
                  <Button asChild variant="secondary" size="lg" className="rounded-lg">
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
