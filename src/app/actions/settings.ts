"use server";

import { requireUser } from "@/lib/session";
import { prisma } from "@/lib/db";
import { deleteAllUserFiles } from "@/lib/storage";
import { signOut } from "@/auth";

export async function deleteAccountAction() {
  const user = await requireUser();
  await deleteAllUserFiles(user.id);
  await prisma.user.delete({ where: { id: user.id } });
  await signOut({ redirectTo: "/" });
}
