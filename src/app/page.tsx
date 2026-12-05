import Link from "next/link";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";

export default async function LandingPage() {
  const session = await auth();
  return (
    <div className="min-h-screen bg-bg">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <p className="text-sm font-semibold tracking-tight">Resume Autopilot</p>
        <Button asChild variant="secondary" size="sm">
          <Link href={session ? "/app" : "/login"}>{session ? "Open app" : "Sign in"}</Link>
        </Button>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">Career record, not a template mill</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-text">
          Upload your resume once. Keep it current without rewriting the document.
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-muted">
          Resume Autopilot extracts a structured career record, preserves your original layout, syncs merged GitHub pull
          requests as evidence, and generates a strictly one-page PDF. It will not invent metrics or overwrite your name.
        </p>
        <div className="mt-8 flex gap-3">
          <Button asChild>
            <Link href="/login">Get started</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
        <ul className="mt-16 grid gap-4 sm:grid-cols-3">
          {[
            ["Original template", "Section order, type scale, and margins are stored as a reusable profile."],
            ["Evidence-backed GitHub", "Merged PRs are counted separately from contribution graph totals."],
            ["One page, enforced", "Export is blocked unless the PDF is exactly one selectable page."],
          ].map(([title, body]) => (
            <li key={title} className="rounded-lg border border-border bg-surface p-4">
              <p className="text-sm font-semibold">{title}</p>
              <p className="mt-2 text-sm text-muted">{body}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
