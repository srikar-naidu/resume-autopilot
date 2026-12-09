import { mkdir, readFile, stat, unlink, writeFile, rm } from "fs/promises";
import path from "path";

const ROOT = path.join(process.cwd(), "storage");

function safeJoin(userId: string, ...parts: string[]) {
  if (!userId || userId.includes("..") || userId.includes("/") || userId.includes("\\")) {
    throw new Error("Invalid user id");
  }
  for (const p of parts) {
    if (p.includes("..") || path.isAbsolute(p)) throw new Error("Invalid path");
  }
  return path.join(ROOT, "users", userId, ...parts);
}

export async function saveUserFile(
  userId: string,
  relativeName: string,
  bytes: Buffer | Uint8Array,
): Promise<string> {
  const dest = safeJoin(userId, relativeName);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
  return dest;
}

export async function readUserFile(storagePath: string, userId: string): Promise<Buffer> {
  const expectedPrefix = path.resolve(safeJoin(userId));
  const resolved = path.resolve(storagePath);
  if (!resolved.startsWith(expectedPrefix)) {
    throw new Error("Forbidden file path");
  }
  return readFile(resolved);
}

/** Size in bytes of a stored file, or 0 if it is missing / outside the user's folder. */
export async function userFileSize(storagePath: string, userId: string): Promise<number> {
  const expectedPrefix = path.resolve(safeJoin(userId));
  const resolved = path.resolve(storagePath);
  if (!resolved.startsWith(expectedPrefix)) return 0;
  try {
    return (await stat(resolved)).size;
  } catch {
    return 0;
  }
}

export async function deleteUserFile(storagePath: string, userId: string) {
  const expectedPrefix = path.resolve(safeJoin(userId));
  const resolved = path.resolve(storagePath);
  if (!resolved.startsWith(expectedPrefix)) return;
  await unlink(resolved).catch(() => undefined);
}

export async function deleteAllUserFiles(userId: string) {
  await rm(path.resolve(safeJoin(userId)), { recursive: true, force: true });
}
