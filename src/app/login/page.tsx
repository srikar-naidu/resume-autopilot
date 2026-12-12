import { ArrowRight, Github, ShieldCheck, Sparkles } from "lucide-react";
import { signInDev, signInGithub } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { isDevelopmentAuthEnabled } from "@/lib/auth-mode";

export default function LoginPage() {
  const dev = isDevelopmentAuthEnabled();
  const githubReady = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-30" aria-hidden />
      <div
        className="pointer-events-none absolute left-1/2 top-1/3 h-[30rem] w-[30rem] -translate-x-1/2 rounded-full bg-accent/12 blur-[120px]"
        aria-hidden
      />

      <div className="glass-strong animate-scale-in relative w-full max-w-md rounded-4xl p-9 shadow-[var(--shadow-soft)]">
        <span className="grid h-11 w-11 place-items-center rounded-2xl border border-accent/25 bg-accent/12 text-accent">
          <Sparkles className="h-4 w-4" />
        </span>
        <h1 className="mt-6 font-display text-3xl font-medium leading-tight">Welcome back, pilot</h1>
        <p className="mt-2.5 text-sm text-muted">Your résumé, on autopilot</p>

        <p className="mt-6 text-sm leading-relaxed text-muted">
          GitHub OAuth is the production path. Personal access tokens are never collected in this form.
        </p>

        <div className="mt-7 flex flex-col gap-3.5">
          <form action={signInGithub}>
            <Button className="w-full" size="lg" type="submit" disabled={!githubReady}>
              <Github className="h-4 w-4" />
              Continue with GitHub
            </Button>
          </form>
          {!githubReady ? (
            <p className="text-xs text-muted">
              Set <code className="font-mono text-[11px] text-accent">AUTH_GITHUB_ID</code> and{" "}
              <code className="font-mono text-[11px] text-accent">AUTH_GITHUB_SECRET</code> to enable OAuth.
            </p>
          ) : null}
          {dev ? (
            <form action={signInDev}>
              <Button className="w-full" size="lg" variant="secondary" type="submit">
                Enter dev mode
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
          ) : null}
        </div>

        {dev ? (
          <div className="mt-7 flex items-start gap-2.5 rounded-2xl border border-warning/20 bg-warning/10 p-3.5">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
            <p className="text-[11px] leading-relaxed text-warning">
              Dev mode — GitHub data may be simulated and is clearly labelled as such.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
