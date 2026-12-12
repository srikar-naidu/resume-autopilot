import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import { readUserFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;

  const version = await prisma.resumeVersion.findFirst({
    where: { id, userId: session.user.id },
  });
  if (version) {
    const bytes = await readUserFile(version.storagePath, session.user.id);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="resume-v${version.number}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const original = await prisma.resumeDocument.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!original) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const bytes = await readUserFile(original.storagePath, session.user.id);
  return new NextResponse(new Uint8Array(bytes), {
    headers: {
      "Content-Type": original.mimeType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${original.filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
