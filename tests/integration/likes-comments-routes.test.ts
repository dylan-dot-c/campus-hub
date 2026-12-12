import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// The like and comment routes against in-memory PGlite, with identity mocked
// like tests/integration/profiles.test.ts (see docs/specs/posts/likes-comments.md)

const identity = vi.hoisted(() => ({ id: "jane" }));
vi.mock("../../packages/auth/src/current-user", () => ({ currentUserId: async () => identity.id || null }));

type PrismaClient = import("@project/db").PrismaClient;
let prisma: PrismaClient;
let like: typeof import("../../apps/web/app/api/posts/[id]/like/route");
let comments: typeof import("../../apps/web/app/api/posts/[id]/comments/route");

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@project/db")).prisma;
  like = await import("../../apps/web/app/api/posts/[id]/like/route");
  comments = await import("../../apps/web/app/api/posts/[id]/comments/route");

  await prisma.student.createMany({
    data: [
      { id: "jane", email: "jane@qc.cuny.edu", passwordHash: "x" },
      { id: "marcus", email: "marcus@baruch.cuny.edu", passwordHash: "x" },
    ],
  });
  await prisma.profile.createMany({
    data: [{ studentId: "jane", name: "Jane Doe" }, { studentId: "marcus", name: "Marcus Lee" }],
  });
}, 30000);

beforeEach(async () => {
  identity.id = "jane";
  await prisma.post.deleteMany(); // likes and comments cascade
  await prisma.post.create({ data: { id: "post", studentId: "marcus", title: "Library?", content: "" } });
});

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const url = (id: string, path: string) => `http://localhost/api/posts/${id}/${path}`;
const req = (method: string, id: string, path: string, body?: string) =>
  new Request(url(id, path), { method, headers: { "Content-Type": "application/json" }, body });

describe("PUT / DELETE /api/posts/:id/like", () => {
  it("PUT likes once, even when repeated", async () => {
    for (let i = 0; i < 2; i++) {
      const res = await like.PUT(req("PUT", "post", "like"), ctx("post"));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ liked: true, likeCount: 1 });
    }
    expect(await prisma.like.findMany({ select: { studentId: true } })).toEqual([{ studentId: "jane" }]);
  });

  it("DELETE unlikes, and is fine when not liked", async () => {
    await like.PUT(req("PUT", "post", "like"), ctx("post"));
    for (let i = 0; i < 2; i++) {
      const res = await like.DELETE(req("DELETE", "post", "like"), ctx("post"));
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ liked: false, likeCount: 0 });
    }
  });

  it("returns 404 NOT_FOUND for an unknown post", async () => {
    for (const handler of [like.PUT, like.DELETE]) {
      const res = await handler(req("PUT", "nope", "like"), ctx("nope"));
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: { code: "NOT_FOUND", message: "Post not found" } });
    }
  });

  it("returns 401 when signed out and writes nothing", async () => {
    identity.id = "";
    for (const handler of [like.PUT, like.DELETE]) {
      const res = await handler(req("PUT", "post", "like"), ctx("post"));
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({ error: { code: "UNAUTHENTICATED" } });
    }
    expect(await prisma.like.count()).toBe(0);
  });

  it("hides unexpected database errors", async () => {
    const spy = vi.spyOn(prisma.like, "createMany").mockRejectedValueOnce(new Error("secret database detail"));
    try {
      const res = await like.PUT(req("PUT", "post", "like"), ctx("post"));
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({ error: { code: "INTERNAL_ERROR", message: "Couldn't save your like. Try again." } });
    } finally { spy.mockRestore(); }
  });
});

describe("POST /api/posts/:id/comments", () => {
  const post = (body: string, id = "post") => comments.POST(req("POST", id, "comments", body), ctx(id));

  it("creates a trimmed comment by the signed-in student", async () => {
    const res = await post(JSON.stringify({ content: "  Try the 3rd floor  " }));
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({
      comment: { id: expect.any(String), content: "Try the 3rd floor", createdAt: expect.any(String), author: { id: "jane", name: "Jane Doe", profileUrl: null } },
    });
    expect(await prisma.comment.findMany({ select: { studentId: true } })).toEqual([{ studentId: "jane" }]);
  });

  it.each([
    ["empty", { content: "   " }, "Comment can't be empty."],
    ["too long", { content: "x".repeat(501) }, "Comments can be at most 500 characters."],
    ["a smuggled studentId", { content: "Hi", studentId: "marcus" }, undefined],
  ])("returns 400 VALIDATION for %s and writes nothing", async (_, body, message) => {
    const res = await post(JSON.stringify(body));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error.code).toBe("VALIDATION");
    if (message) expect(json.error.message).toBe(message);
    expect(await prisma.comment.count()).toBe(0);
  });

  it("returns 400 BAD_JSON for a body that isn't JSON", async () => {
    const res = await post("not json");
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: { code: "BAD_JSON", message: "Body must be valid JSON" } });
  });

  it("returns 404 NOT_FOUND for an unknown post", async () => {
    const res = await post(JSON.stringify({ content: "Hi" }), "nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("returns 401 when signed out and writes nothing", async () => {
    identity.id = "";
    const res = await post(JSON.stringify({ content: "Hi" }));
    expect(res.status).toBe(401);
    expect(await prisma.comment.count()).toBe(0);
  });
});

describe("GET /api/posts/:id/comments", () => {
  const get = (id = "post") => comments.GET(req("GET", id, "comments"), ctx(id));

  it("lists comments oldest first with author names only", async () => {
    await prisma.comment.createMany({
      data: [
        { studentId: "jane", postId: "post", content: "Second", createdAt: new Date(2026, 0, 1, 2) },
        { studentId: "marcus", postId: "post", content: "First", createdAt: new Date(2026, 0, 1, 1) },
      ],
    });
    const res = await get();
    expect(res.status).toBe(200);
    const { comments: list } = await res.json();
    expect(list.map((c: { content: string; author: { name: string } }) => [c.content, c.author.name]))
      .toEqual([["First", "Marcus Lee"], ["Second", "Jane Doe"]]);
    expect(JSON.stringify(list)).not.toMatch(/studentId|@|passwordHash/);
  });

  it("returns 404 NOT_FOUND for an unknown post", async () => {
    const res = await get("nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toMatchObject({ error: { code: "NOT_FOUND" } });
  });

  it("returns 401 when signed out", async () => {
    identity.id = "";
    expect((await get()).status).toBe(401);
  });
});
