import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { Card, CardTitle } from "@/components/ui/card";
import { ProfileForm } from "@/components/forms/profile-form";
import { DeleteAccountButton } from "@/components/forms/delete-account";
import { UploadReview } from "@/components/forms/upload-review";

export default async function SettingsPage() {
  const user = await requireUser();
  const profile = await prisma.careerProfile.findUnique({ where: { userId: user.id } });

  return (
    <div className="space-y-8">
      <h1 className="animate-fade-up text-2xl font-semibold tracking-tight">Settings</h1>
      <Card>
        <CardTitle>Replace original résumé</CardTitle>
        <p className="mt-1 text-sm text-muted">
          Uploading again rebuilds your template profile. Confirm extraction before the previous upload&apos;s entities
          are replaced.
        </p>
        <div className="mt-4">
          <UploadReview />
        </div>
      </Card>
      <Card>
        <CardTitle>Career record</CardTitle>
        <p className="mt-1 text-sm text-muted">
          Your fixed details plus every project, experience, and skill entry. Edit or remove anything from there.
        </p>
        <div className="mt-4">
          <Link
            href="/app/career"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
          >
            Open career record <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </Card>
      {profile ? (
        <Card>
          <CardTitle>Profile basics</CardTitle>
          <div className="mt-4">
            <ProfileForm profile={profile} />
          </div>
        </Card>
      ) : null}
      <Card>
        <CardTitle>Delete everything</CardTitle>
        <p className="mt-2 text-sm text-muted">Removes files, GitHub tokens, and the career record for this account.</p>
        <div className="mt-4">
          <DeleteAccountButton />
        </div>
      </Card>
    </div>
  );
}
