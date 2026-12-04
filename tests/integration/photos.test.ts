import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// GET /api/photos/[...name] and photoUrl in the feed, against in-memory
// PGlite with fake blob storage, like post-photo.test.ts
// (see docs/specs/posts/posts.md and feed.md).

const identity = vi.hoisted(() => ({ id: "jane" }));
vi.mock("../../packages/auth/src/current-user", () => ({ currentUserId: async () => identity.id || null }));

const blobs = vi.hoisted(() => new Map<string, { data: Uint8Array; contentType: string }>());
vi.mock("../../packages/services/src/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../packages/services/src/storage")>()),
  downloadAttachment: async (name: string) => blobs.get(name) ?? null,
}));

type PrismaClient = import("@project/db").PrismaClient;
let prisma: PrismaClient;
let photos: typeof import("../../apps/web/app/api/photos/[...name]/route");
let feed: typeof import("../../apps/web/app/api/feed/route");

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@project/db")).prisma;
  photos = await import("../../apps/web/app/api/photos/[...name]/route");
  feed = await import("../../apps/web/app/api/feed/route");
  await prisma.student.create({ data: { id: "jane", email: "jane@qc.cuny.edu", passwordHash: "x" } });
}, 30000);

beforeEach(async () => {
  identity.id = "jane";
  blobs.clear();
  await prisma.post.deleteMany();
  await prisma.post.create({ data: { id: "p1", studentId: "jane", title: "Quad", content: "", photo: "p1/quad.png" } });
  blobs.set("p1/quad.png", { data: PNG, contentType: "image/png" });
});

const get = (...segments: string[]) =>
  photos.GET(new Request(`http://localhost/api/photos/${segments.join("/")}`), { params: Promise.resolve({ name: segments }) });

describe("GET /api/photos/[...name]", () => {
  it("returns the bytes with the stored content type", async () => {
    const res = await get("p1", "quad.png");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(PNG);
  });

  it("returns 401 when signed out, without reading storage", async () => {
    identity.id = "";
    const res = await get("p1", "quad.png");
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
  });

  it("returns 404 for a name no post uses", async () => {
    const res = await get("p1", "nope.png");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: { code: "NOT_FOUND", message: "Photo not found" } });
  });

  it("returns 404 for a blob that exists but isn't a post's photo", async () => {
    blobs.set("private/secret.png", { data: PNG, contentType: "image/png" });
    expect((await get("private", "secret.png")).status).toBe(404);
  });

  it("returns 404 when the post names a photo that storage no longer has", async () => {
    blobs.clear();
    expect((await get("p1", "quad.png")).status).toBe(404);
  });
});

describe("photoUrl in GET /api/feed", () => {
  it("is /api/photos/<name> for a post with a photo, null without", async () => {
    await prisma.post.create({ data: { id: "p2", studentId: "jane", title: "Plain", content: "", createdAt: new Date(0) } });
    const res = await feed.GET();
    expect(res.status).toBe(200);
    const { posts } = await res.json();
    expect(posts.map((p: { title: string; photoUrl: string | null }) => [p.title, p.photoUrl])).toEqual([
      ["Quad", "/api/photos/p1/quad.png"],
      ["Plain", null],
    ]);
    expect(posts[0]).not.toHaveProperty("photo");
  });

  it("serves the photo at the photoUrl the feed gives", async () => {
    const { posts } = await (await feed.GET()).json();
    const segments = (posts[0].photoUrl as string).replace("/api/photos/", "").split("/");
    expect((await get(...segments)).status).toBe(200);
  });
});
