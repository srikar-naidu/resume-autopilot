import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteAllUserFiles, readUserFile, saveUserFile } from "@/lib/storage";

describe("Supabase private file storage", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("stores user-scoped files privately and reads them with server credentials", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "server-only-test-key");
    vi.stubEnv("SUPABASE_STORAGE_BUCKET", "private-resumes");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("{}", { status: 200 }))
      .mockResolvedValueOnce(new Response(new Uint8Array([37, 80, 68, 70]), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const storagePath = await saveUserFile("user-123", "originals/resume.pdf", Buffer.from("%PDF"));
    const bytes = await readUserFile(storagePath, "user-123");

    expect(storagePath).toBe("supabase://private-resumes/users/user-123/originals/resume.pdf");
    expect(bytes.toString()).toBe("%PDF");
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://project.supabase.co/storage/v1/object/private-resumes/users/user-123/originals/resume.pdf",
    );
    expect((fetchMock.mock.calls[0][1]?.headers as Headers).get("x-upsert")).toBe("true");
    expect((fetchMock.mock.calls[1][1]?.headers as Headers).get("Authorization")).toBe(
      "Bearer server-only-test-key",
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      "https://project.supabase.co/storage/v1/object/authenticated/private-resumes/users/user-123/originals/resume.pdf",
    );
  });

  it("rejects paths belonging to a different user before making a storage request", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "server-only-test-key");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      readUserFile("supabase://resume-files/users/other-user/originals/resume.pdf", "user-123"),
    ).rejects.toThrow("Forbidden file path.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("limits account cleanup listing to the exact user folder", async () => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("SUPABASE_URL", "https://project.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "server-only-test-key");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ name: "originals", id: null, metadata: null }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify([{ name: "resume.pdf", id: "object-id", metadata: {} }]), { status: 200 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await deleteAllUserFiles("user-123");

    expect(JSON.parse(fetchMock.mock.calls[0][1]?.body as string).prefix).toBe("users/user-123/");
    expect(JSON.parse(fetchMock.mock.calls[1][1]?.body as string).prefix).toBe("users/user-123/originals/");
    expect(JSON.parse(fetchMock.mock.calls[2][1]?.body as string).prefixes).toEqual([
      "users/user-123/originals/resume.pdf",
    ]);
  });
});
