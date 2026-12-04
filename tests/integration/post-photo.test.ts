import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// POST /api/posts with an optional photo, against in-memory PGlite.
// Identity is mocked like profiles.test.ts; blob storage is mocked because
// tests need no running services (see docs/specs/posts/posts.md).

const identity = vi.hoisted(() => ({ id: "jane" }));
vi.mock("../../packages/auth/src/current-user", () => ({ currentUserId: async () => identity.id || null }));

const storage = vi.hoisted(() => ({
  available: true,
  upload: vi.fn(async (itemId: string, filename: string) => `${itemId}/${filename}`),
}));
vi.mock("../../packages/services/src/storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../packages/services/src/storage")>()),
  storageAvailable: async () => storage.available,
  uploadAttachment: storage.upload,
}));

type PrismaClient = import("@project/db").PrismaClient;
let prisma: PrismaClient;
let posts: typeof import("../../apps/web/app/api/posts/route");
let MAX: number;

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@project/db")).prisma;
  posts = await import("../../apps/web/app/api/posts/route");
  MAX = (await import("../../packages/services/src/storage")).MAX_ATTACHMENT_BYTES;
  await prisma.student.create({ data: { id: "jane", email: "jane@qc.cuny.edu", passwordHash: "x" } });
}, 30000);

beforeEach(async () => {
  identity.id = "jane";
  storage.available = true;
  storage.upload.mockClear();
  storage.upload.mockImplementation(async (itemId: string, filename: string) => `${itemId}/${filename}`);
  await prisma.post.deleteMany();
});

function send(photo?: File, fields: Record<string, string> = { title: "Campus view", content: "From the quad" }) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  if (photo) form.set("photo", photo);
  return posts.POST(new Request("http://localhost/api/posts", { method: "POST", body: form }));
}

const image = (type: string, bytes = 10, name = "quad.jpg") => new File([new Uint8Array(bytes)], name, { type });

async function expect400(res: Response, message: string) {
  expect(res.status).toBe(400);
  expect(await res.json()).toEqual({ error: { code: "VALIDATION", message } });
  expect(await prisma.post.count()).toBe(0);
  expect(storage.upload).not.toHaveBeenCalled();
}

describe("POST /api/posts with a photo", () => {
  it("saves the uploaded blob name on the post", async () => {
    const res = await send(image("image/jpeg"));
    expect(res.status).toBe(201);
    const { post } = await res.json();
    expect(post.photo).toBe(`${post.id}/quad.jpg`);
    expect(storage.upload).toHaveBeenCalledWith(post.id, "quad.jpg", "image/jpeg", expect.any(ArrayBuffer));
    expect((await prisma.post.findUniqueOrThrow({ where: { id: post.id } })).photo).toBe(`${post.id}/quad.jpg`);
  });

  it.each(["image/png", "image/webp"])("accepts %s", async (type) => {
    expect((await send(image(type, 10, "pic"))).status).toBe(201);
  });

  it.each(["image/gif", "application/pdf", "text/html", ""])("rejects type %j with 400", async (type) => {
    await expect400(await send(image(type)), "Photo must be a JPG, PNG or WebP under 5 MB.");
  });

  it("rejects a photo over MAX_ATTACHMENT_BYTES with 400", async () => {
    await expect400(await send(image("image/png", MAX + 1)), "Photo must be a JPG, PNG or WebP under 5 MB.");
  });

  // the declared Content-Length is checked before the body is read
  const declaring = (contentLength: number) => {
    const form = new FormData();
    form.set("title", "Campus view");
    return posts.POST(new Request("http://localhost/api/posts", {
      method: "POST", body: form, headers: { "Content-Length": String(contentLength) },
    }));
  };

  it("returns 413 TOO_LARGE for a request over the limit plus 100 KB, before reading it", async () => {
    const res = await declaring(MAX + 100_001);
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: { code: "TOO_LARGE", message: "Upload is too large." } });
    expect(await prisma.post.count()).toBe(0);
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("lets a request of exactly the limit plus 100 KB through to the normal checks", async () => {
    // the tiny test body doesn't match the declared length, so reading it
    // fails later (400); what matters is that the size guard let it pass
    expect((await declaring(MAX + 100_000)).status).not.toBe(413);
  });

  it("accepts a photo of exactly MAX_ATTACHMENT_BYTES", async () => {
    expect((await send(image("image/png", MAX))).status).toBe(201);
  });

  it("still validates the title first", async () => {
    await expect400(await send(image("image/jpeg"), { title: "   ", content: "" }), "Title is required");
  });

  it("returns 503 and saves nothing when storage is down", async () => {
    storage.available = false;
    const res = await send(image("image/jpeg"));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ error: { code: "STORAGE_UNAVAILABLE" } });
    expect(await prisma.post.count()).toBe(0);
  });

  it("removes the post again when the upload fails", async () => {
    storage.upload.mockRejectedValueOnce(new Error("secret blob detail"));
    const res = await send(image("image/jpeg"));
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
    expect(await prisma.post.count()).toBe(0);
  });

  it("returns 401 when signed out and uploads nothing", async () => {
    identity.id = "";
    expect((await send(image("image/jpeg"))).status).toBe(401);
    expect(storage.upload).not.toHaveBeenCalled();
  });
});

describe("POST /api/posts without a photo", () => {
  it("works as form data with no photo field", async () => {
    const res = await send();
    expect(res.status).toBe(201);
    expect((await res.json()).post).toMatchObject({ title: "Campus view", content: "From the quad", photo: null });
    expect(storage.upload).not.toHaveBeenCalled();
  });

  it("treats an empty file input as no photo", async () => {
    const res = await send(new File([], "", { type: "application/octet-stream" }));
    expect(res.status).toBe(201);
    expect((await res.json()).post.photo).toBeNull();
  });

  it("still accepts JSON, as the current form sends", async () => {
    const res = await posts.POST(new Request("http://localhost/api/posts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Plain", content: "No photo" }),
    }));
    expect(res.status).toBe(201);
    expect((await res.json()).post.photo).toBeNull();
  });
});
