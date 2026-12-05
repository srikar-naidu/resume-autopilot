import { signInDev, signInGithub } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function LoginPage() {
  const dev = process.env.AUTH_DEV_MODE === "true";
  const githubReady = Boolean(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);

  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-md rounded-lg border border-border bg-surface p-6">
        <p className="text-sm font-semibold tracking-tight">Sign in to Resume Autopilot</p>
        <p className="mt-2 text-sm text-muted">
          GitHub OAuth is the production path. Personal access tokens are never collected in this form.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <form action={signInGithub}>
            <Button className="w-full" type="submit" disabled={!githubReady}>
              Continue with GitHub
            </Button>
          </form>
          {!githubReady ? (
            <p className="text-xs text-muted">Set AUTH_GITHUB_ID and AUTH_GITHUB_SECRET to enable OAuth.</p>
          ) : null}
          {dev ? (
            <form action={signInDev}>
              <Button className="w-full" variant="secondary" type="submit">
                Continue in development mode
              </Button>
            </form>
          ) : null}
        </div>
        {dev ? (
          <div className="mt-4">
            <Badge tone="warning">Development mode — GitHub data may be simulated</Badge>
          </div>
        ) : null}
      </div>
    </div>
  );
}
