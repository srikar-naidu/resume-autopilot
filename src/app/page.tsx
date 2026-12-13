import Link from "next/link";
import { ArrowDownRight, ArrowRight, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { Button } from "@/components/ui/button";

const STEPS = [
  {
    number: "01",
    title: "Bring what you have",
    body: "Upload a PDF or DOCX. Your existing layout becomes the starting point.",
  },
  {
    number: "02",
    title: "Keep the facts yours",
    body: "Review extracted details and decide what belongs in your career record.",
  },
  {
    number: "03",
    title: "Make the next version",
    body: "Add verified GitHub work, refine the page, and export when it is ready.",
  },
];

function ResumeSpecimen() {
  return (
    <figure className="landing-specimen">
      <figcaption className="landing-specimen-caption">
        <span>Example résumé</span>
        <span>Private to your account</span>
      </figcaption>
      <article
        aria-label="Example résumé layout, not a real person's résumé"
        className="landing-paper"
      >
        <header className="landing-paper-header">
          <div>
            <p className="landing-paper-name">Your Name</p>
            <p className="landing-paper-role">Your role · Your location</p>
          </div>
          <span className="landing-paper-mark" aria-hidden="true">
            CV
          </span>
        </header>
        <section className="landing-paper-section">
          <h2>Experience</h2>
          <div className="landing-paper-entry">
            <div className="landing-paper-entry-heading">
              <strong>Your latest role</strong>
              <span>Dates</span>
            </div>
            <p>A concise result, written in your own words.</p>
          </div>
          <div className="landing-paper-entry">
            <div className="landing-paper-entry-heading">
              <strong>A project you can stand behind</strong>
              <span>Project</span>
            </div>
            <p>Relevant details stay tied to your evidence.</p>
          </div>
        </section>
        <section className="landing-paper-section landing-paper-skills">
          <h2>Skills</h2>
          <p>Only include the tools and technologies you choose.</p>
        </section>
      </article>
    </figure>
  );
}

export default async function LandingPage() {
  const session = await auth();
  const dashboardHref = session ? "/app" : "/login";

  return (
    <div className="landing-page min-h-[100dvh]">
      <header className="landing-header">
        <Link href="/" className="landing-brand" aria-label="Resume Autopilot home">
          <span className="landing-brand-mark">
            <Sparkles aria-hidden="true" />
          </span>
          <span>Resume Autopilot</span>
        </Link>
        <nav className="landing-nav" aria-label="Main navigation">
          <Link href="#how-it-works" className="landing-nav-link">
            How it works
          </Link>
          <Button asChild size="sm" className="landing-nav-cta">
            <Link href={dashboardHref}>{session ? "Open dashboard" : "Sign in"}</Link>
          </Button>
        </nav>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-copy">
            <h1>
              <span>Keep your experience.</span>
              <span>Change the story.</span>
            </h1>
            <p className="landing-intro">
              Keep your résumé format, review every detail, and build new versions from a private record tied to your account.
            </p>
            <div className="landing-hero-actions">
              <Button asChild size="lg" className="landing-primary-cta">
                <Link href={dashboardHref}>
                  {session ? "Open your workspace" : "Continue with GitHub"}
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Link href="#how-it-works" className="landing-text-link">
                See how it works
                <ArrowDownRight aria-hidden="true" />
              </Link>
            </div>
          </div>
          <ResumeSpecimen />
        </section>

        <section id="how-it-works" className="landing-process">
          <div className="landing-process-heading">
            <h2>Your experience, in your hands.</h2>
            <p>
              Nothing gets added to your résumé just because a tool found it. Review each detail and decide what to keep.
            </p>
          </div>
          <ol className="landing-steps">
            {STEPS.map((step) => (
              <li key={step.number} className="landing-step">
                <span className="landing-step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="landing-footer">
        <span>Resume Autopilot</span>
        <span>Made for the work you have actually done.</span>
      </footer>
    </div>
  );
}
