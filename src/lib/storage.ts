import { mkdir, readFile, stat, unlink, writeFile, rm } from "fs/promises";
import path from "path";

const ROOT = path.join(process.cwd(), "storage");
const STORAGE_SCHEME = "supabase:";
const LIST_PAGE_SIZE = 1000;

type SupabaseStorageConfig = {
  projectUrl: string;
  serviceRoleKey: string;
  bucket: string;
};

type ListedObject = {
  name: string;
  id?: string | null;
  metadata?: Record<string, unknown> | null;
};

function safeJoin(userId: string, ...parts: string[]) {
  if (!userId || userId.includes("..") || userId.includes("/") || userId.includes("\\")) {
    throw new Error("Invalid user id");
  }
  for (const part of parts) {
    if (part.includes("..") || path.isAbsolute(part)) throw new Error("Invalid path");
  }
  return path.join(ROOT, "users", userId, ...parts);
}

function storageConfig(): SupabaseStorageConfig | null {
  const projectUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!projectUrl && !serviceRoleKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for durable production file storage.");
    }
    return null;
  }
  if (!projectUrl || !serviceRoleKey) {
    throw new Error("Both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for Supabase Storage.");
  }
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(projectUrl);
  } catch {
    throw new Error("SUPABASE_URL must be a valid absolute URL.");
  }
  if (parsedUrl.protocol !== "https:" && process.env.NODE_ENV === "production") {
    throw new Error("SUPABASE_URL must use HTTPS in production.");
  }
  return {
    projectUrl: parsedUrl.origin,
    serviceRoleKey,
    bucket: process.env.SUPABASE_STORAGE_BUCKET || "resume-files",
  };
}

function safeObjectPath(userId: string, relativeName: string) {
  safeJoin(userId, relativeName);
  return `users/${userId}/${relativeName.replace(/\\/g, "/")}`;
}

function objectUrl(config: SupabaseStorageConfig, objectPath: string, authenticated = false) {
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  const access = authenticated ? "/authenticated" : "";
  return `${config.projectUrl}/storage/v1/object${access}/${encodeURIComponent(config.bucket)}/${encodedPath}`;
}

function storageHeaders(config: SupabaseStorageConfig, extra?: HeadersInit): Headers {
  const headers = new Headers(extra);
  headers.set("apikey", config.serviceRoleKey);
  headers.set("Authorization", `Bearer ${config.serviceRoleKey}`);
  return headers;
}

function parseSupabaseStoragePath(storagePath: string, userId: string, config: SupabaseStorageConfig) {
  let parsed: URL;
  try {
    parsed = new URL(storagePath);
  } catch {
    throw new Error("Invalid stored file path.");
  }
  const objectPath = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
  if (
    parsed.protocol !== STORAGE_SCHEME ||
    parsed.hostname !== config.bucket ||
    !objectPath.startsWith(`users/${userId}/`)
  ) {
    throw new Error("Forbidden file path.");
  }
  return objectPath;
}

async function listUserObjects(config: SupabaseStorageConfig, prefix: string): Promise<string[]> {
  const objects: string[] = [];
  let offset = 0;
  const folderPrefix = prefix.replace(/\/+$/, "");
  while (true) {
    const response = await fetch(
      `${config.projectUrl}/storage/v1/object/list/${encodeURIComponent(config.bucket)}`,
      {
        method: "POST",
        headers: storageHeaders(config, { "Content-Type": "application/json" }),
        body: JSON.stringify({
          prefix: `${folderPrefix}/`,
          limit: LIST_PAGE_SIZE,
          offset,
          sortBy: { column: "name", order: "asc" },
        }),
        cache: "no-store",
      },
    );
    if (!response.ok) throw new Error(`Could not list private résumé files (storage returned ${response.status}).`);
    const entries = (await response.json()) as ListedObject[];
    for (const entry of entries) {
      const entryPath = `${folderPrefix}/${entry.name}`;
      if (entry.id == null || entry.metadata == null) {
        objects.push(...(await listUserObjects(config, entryPath)));
      } else {
        objects.push(entryPath);
      }
    }
    if (entries.length < LIST_PAGE_SIZE) break;
    offset += LIST_PAGE_SIZE;
  }
  return objects;
}

export async function saveUserFile(
  userId: string,
  relativeName: string,
  bytes: Buffer | Uint8Array,
): Promise<string> {
  const config = storageConfig();
  const objectPath = safeObjectPath(userId, relativeName);
  if (!config) {
    const destination = safeJoin(userId, relativeName);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, bytes);
    return destination;
  }

  const response = await fetch(objectUrl(config, objectPath), {
    method: "POST",
    headers: storageHeaders(config, {
      "Content-Type": "application/octet-stream",
      "x-upsert": "true",
    }),
    body: Buffer.from(bytes),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Could not save résumé file to private storage (storage returned ${response.status}).`);
  return `${STORAGE_SCHEME}//${config.bucket}/${objectPath}`;
}

export async function readUserFile(storagePath: string, userId: string): Promise<Buffer> {
  const config = storageConfig();
  if (storagePath.startsWith(STORAGE_SCHEME)) {
    if (!config) throw new Error("Supabase Storage is not configured.");
    const objectPath = parseSupabaseStoragePath(storagePath, userId, config);
    const response = await fetch(objectUrl(config, objectPath, true), {
      headers: storageHeaders(config),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Could not read résumé file from private storage (storage returned ${response.status}).`);
    return Buffer.from(await response.arrayBuffer());
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("This résumé uses local-only storage. Re-upload it after configuring production file storage.");
  }
  const expectedPrefix = path.resolve(safeJoin(userId)) + path.sep;
  const resolved = path.resolve(storagePath);
  if (!resolved.startsWith(expectedPrefix)) throw new Error("Forbidden file path");
  return readFile(resolved);
}

/** Size in bytes of a stored file, or 0 if it is missing. */
export async function userFileSize(storagePath: string, userId: string): Promise<number> {
  const config = storageConfig();
  if (storagePath.startsWith(STORAGE_SCHEME)) {
    if (!config) throw new Error("Supabase Storage is not configured.");
    const objectPath = parseSupabaseStoragePath(storagePath, userId, config);
    const response = await fetch(objectUrl(config, objectPath, true), {
      method: "HEAD",
      headers: storageHeaders(config),
      cache: "no-store",
    });
    if (response.status === 404) return 0;
    if (!response.ok) throw new Error(`Could not inspect résumé file in private storage (storage returned ${response.status}).`);
    return Number(response.headers.get("content-length") || 0);
  }
  if (process.env.NODE_ENV === "production") return 0;
  const expectedPrefix = path.resolve(safeJoin(userId)) + path.sep;
  const resolved = path.resolve(storagePath);
  if (!resolved.startsWith(expectedPrefix)) return 0;
  try {
    return (await stat(resolved)).size;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return 0;
    throw error;
  }
}

export async function deleteUserFile(storagePath: string, userId: string) {
  const config = storageConfig();
  if (storagePath.startsWith(STORAGE_SCHEME)) {
    if (!config) throw new Error("Supabase Storage is not configured.");
    const objectPath = parseSupabaseStoragePath(storagePath, userId, config);
    const response = await fetch(`${config.projectUrl}/storage/v1/object/${encodeURIComponent(config.bucket)}`, {
      method: "DELETE",
      headers: storageHeaders(config, { "Content-Type": "application/json" }),
      body: JSON.stringify({ prefixes: [objectPath] }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Could not delete résumé file from private storage (storage returned ${response.status}).`);
    return;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("This résumé uses local-only storage and cannot be deleted from production storage.");
  }
  const expectedPrefix = path.resolve(safeJoin(userId)) + path.sep;
  const resolved = path.resolve(storagePath);
  if (!resolved.startsWith(expectedPrefix)) throw new Error("Forbidden file path");
  await unlink(resolved).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export async function deleteAllUserFiles(userId: string) {
  const config = storageConfig();
  if (!config) {
    await rm(path.resolve(safeJoin(userId)), { recursive: true, force: true });
    return;
  }

  const prefix = `users/${userId}`;
  const objectPaths = await listUserObjects(config, prefix);
  for (let index = 0; index < objectPaths.length; index += 100) {
    const response = await fetch(`${config.projectUrl}/storage/v1/object/${encodeURIComponent(config.bucket)}`, {
      method: "DELETE",
      headers: storageHeaders(config, { "Content-Type": "application/json" }),
      body: JSON.stringify({ prefixes: objectPaths.slice(index, index + 100) }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Could not delete account files from private storage (storage returned ${response.status}).`);
  }
}
