import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient();
const projectUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET || "resume-files";
const localRoot = `${path.resolve(process.cwd(), "storage", "users")}${path.sep}`;

function encodedPath(objectPath) {
  return objectPath.split("/").map(encodeURIComponent).join("/");
}

function isSupabasePath(storagePath) {
  return storagePath.startsWith("supabase://");
}

function isLocalUserPath(storagePath, userId) {
  const resolved = path.resolve(storagePath);
  const expectedPrefix = `${path.resolve(localRoot, userId)}${path.sep}`;
  return resolved.startsWith(expectedPrefix);
}

async function uploadLocalFile(storagePath, userId, category, recordId) {
  if (!isLocalUserPath(storagePath, userId)) {
    throw new Error("A stored file path is outside the expected local user storage folder.");
  }
  const info = await stat(storagePath);
  if (!info.isFile()) throw new Error("A stored resume path is not a regular file.");

  const objectPath = `users/${userId}/migrated/${category}/${recordId}/${path.basename(storagePath)}`;
  const response = await fetch(
    `${projectUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath(objectPath)}`,
    {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/octet-stream",
        "x-upsert": "true",
      },
      body: await readFile(storagePath),
    },
  );
  if (!response.ok) {
    throw new Error(`Could not upload an existing resume file (storage returned ${response.status}).`);
  }
  return `supabase://${bucket}/${objectPath}`;
}

async function migrateRows(model, category, records) {
  let migrated = 0;
  let alreadyRemote = 0;
  let missing = 0;

  for (const record of records) {
    if (isSupabasePath(record.storagePath)) {
      alreadyRemote += 1;
      continue;
    }
    if (!isLocalUserPath(record.storagePath, record.userId)) {
      missing += 1;
      continue;
    }
    try {
      await stat(record.storagePath);
    } catch (error) {
      if ((error && typeof error === "object" && "code" in error && error.code === "ENOENT")) {
        missing += 1;
        continue;
      }
      throw error;
    }

    if (!apply) {
      migrated += 1;
      continue;
    }
    const nextPath = await uploadLocalFile(record.storagePath, record.userId, category, record.id);
    const result = await model.updateMany({
      where: { id: record.id, storagePath: record.storagePath },
      data: { storagePath: nextPath },
    });
    if (result.count !== 1) {
      throw new Error("A resume record changed during migration; re-run the dry-run and inspect the database.");
    }
    migrated += 1;
  }

  return { migrated, alreadyRemote, missing };
}

async function main() {
  if (!projectUrl || !serviceRoleKey) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before running this migration.");
  }
  const [documents, versions] = await Promise.all([
    prisma.resumeDocument.findMany({ select: { id: true, userId: true, storagePath: true } }),
    prisma.resumeVersion.findMany({ select: { id: true, userId: true, storagePath: true } }),
  ]);
  const docResult = await migrateRows(prisma.resumeDocument, "originals", documents);
  const versionResult = await migrateRows(prisma.resumeVersion, "versions", versions);
  const summary = {
    mode: apply ? "applied" : "dry-run",
    originals: docResult,
    versions: versionResult,
    totalLocalFiles: docResult.migrated + versionResult.migrated,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (!apply) console.log("Review the counts, then rerun with --apply to upload and update database paths.");
  if (docResult.missing || versionResult.missing) {
    console.warn("Some database records point to files not present in the local storage folder.");
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Local file migration failed.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
