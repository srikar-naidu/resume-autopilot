import { Target } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { JobForm } from "@/components/forms/job-form";
import { formatDate } from "@/lib/utils";

export default async function JobsPage() {
  const user = await requireUser();
  const jobs = await prisma.jobTarget.findMany({
    where: { userId: user.id },
    include: { versions: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Job tailoring</h1>
      <p className="text-sm text-muted">
        Tailored resumes only use approved career-record facts. Missing job keywords are reported, never invented.
      </p>
      <Card>
        <CardTitle>Paste a job description</CardTitle>
        <div className="mt-4">
          <JobForm />
        </div>
      </Card>
      {jobs.map((job) => (
        <Card key={job.id}>
          <CardTitle>{job.title}</CardTitle>
          <p className="text-xs text-muted">{formatDate(job.createdAt)}</p>
          <ul className="mt-2 text-sm">
            {job.versions.map((v) => (
              <li key={v.id}>
                <a className="text-accent" href={`/api/resume/file/${v.id}`}>
                  Version {v.number} · ATS {v.atsScore}
                </a>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      {!jobs.length ? (
        <EmptyState
          icon={Target}
          title="No tailored versions yet"
          description="Paste a job description above to generate a version that reuses your approved facts."
        />
      ) : null}
    </div>
  );
}
