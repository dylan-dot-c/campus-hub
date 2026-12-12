import { describe, it, expect, beforeAll, beforeEach } from "vitest";

// likePost, unlikePost, createComment, listComments against in-memory PGlite
// (see docs/specs/posts/likes-comments.md)

type PrismaClient = import("@project/db").PrismaClient;
let prisma: PrismaClient;
let likes: typeof import("../../packages/domain/src/queries/likes");
let comments: typeof import("../../packages/domain/src/queries/comments");

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@project/db")).prisma;
  likes = await import("../../packages/domain/src/queries/likes");
  comments = await import("../../packages/domain/src/queries/comments");

  await prisma.student.createMany({
    data: [
      { id: "jane", email: "jane@qc.cuny.edu", passwordHash: "x" },
      { id: "marcus", email: "marcus@baruch.cuny.edu", passwordHash: "x" },
      { id: "priya", email: "priya@lehman.cuny.edu", passwordHash: "x" },
    ],
  });
  await prisma.profile.createMany({
    data: [
      { studentId: "jane", name: "Jane Doe", description: "Private bio", profileUrl: "https://example.test/jane.png" },
      { studentId: "marcus", name: "Marcus Lee" },
      { studentId: "priya", name: "   " }, // blank name → fallback
    ],
  });
}, 30000);

beforeEach(async () => {
  await prisma.post.deleteMany(); // likes and comments cascade
  await prisma.post.create({ data: { id: "post", studentId: "marcus", title: "Where is the library?", content: "" } });
});

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute));

describe("likePost / unlikePost", () => {
  it("likes a post and returns the new count", async () => {
    expect(await likes.likePost("jane", "post")).toEqual({ liked: true, likeCount: 1 });
  });

  it("keeps one like per student per post when liked twice", async () => {
    await likes.likePost("jane", "post");
    expect(await likes.likePost("jane", "post")).toEqual({ liked: true, likeCount: 1 });
    expect(await prisma.like.count()).toBe(1);
  });

  it("counts different students' likes separately, including the author's own", async () => {
    await likes.likePost("jane", "post");
    await likes.likePost("priya", "post");
    expect(await likes.likePost("marcus", "post")).toEqual({ liked: true, likeCount: 3 });
  });

  it("unlike removes only the current student's like", async () => {
    await likes.likePost("jane", "post");
    await likes.likePost("priya", "post");
    expect(await likes.unlikePost("jane", "post")).toEqual({ liked: false, likeCount: 1 });
    expect(await prisma.like.findMany({ select: { studentId: true } })).toEqual([{ studentId: "priya" }]);
  });

  it("unliking a post you never liked is not an error", async () => {
    expect(await likes.unlikePost("jane", "post")).toEqual({ liked: false, likeCount: 0 });
  });

  it("returns null for an unknown post and writes nothing", async () => {
    expect(await likes.likePost("jane", "no-such-post")).toBeNull();
    expect(await likes.unlikePost("jane", "no-such-post")).toBeNull();
    expect(await prisma.like.count()).toBe(0);
  });
});

describe("createComment", () => {
  it("trims the content and returns the comment with the author's name", async () => {
    const comment = await comments.createComment("jane", "post", { content: "  Try the 3rd floor  " });
    expect(comment).toEqual({
      id: expect.any(String), content: "Try the 3rd floor", createdAt: expect.any(Date),
      author: { id: "jane", name: "Jane Doe", profileUrl: "https://example.test/jane.png" },
    });
  });

  it.each([
    ["empty", ""],
    ["only spaces", "   "],
    ["501 characters", "x".repeat(501)],
  ])("rejects %s and writes nothing", async (_, content) => {
    await expect(comments.createComment("jane", "post", { content })).rejects.toThrow();
    expect(await prisma.comment.count()).toBe(0);
  });

  it("accepts exactly 500 characters", async () => {
    expect((await comments.createComment("jane", "post", { content: "x".repeat(500) }))?.content).toHaveLength(500);
  });

  it("rejects a smuggled studentId", async () => {
    const input = { content: "Hi", studentId: "priya" } as unknown as { content: string };
    await expect(comments.createComment("jane", "post", input)).rejects.toThrow();
    expect(await prisma.comment.count()).toBe(0);
  });

  it("returns null for an unknown post and writes nothing", async () => {
    expect(await comments.createComment("jane", "no-such-post", { content: "Hi" })).toBeNull();
    expect(await prisma.comment.count()).toBe(0);
  });
});

describe("listComments", () => {
  it("returns comments oldest first with author names", async () => {
    await prisma.comment.createMany({
      data: [
        { studentId: "jane", postId: "post", content: "Second", createdAt: at(2) },
        { studentId: "marcus", postId: "post", content: "Third", createdAt: at(3) },
        { studentId: "priya", postId: "post", content: "First", createdAt: at(1) },
      ],
    });
    expect((await comments.listComments("post"))?.map((c) => [c.content, c.author.name])).toEqual([
      ["First", "CUNY student"],
      ["Second", "Jane Doe"],
      ["Third", "Marcus Lee"],
    ]);
  });

  it("returns only id, content, createdAt and author.name — no private student data", async () => {
    await comments.createComment("jane", "post", { content: "Hello" });
    const [comment] = (await comments.listComments("post"))!;
    expect(Object.keys(comment!).sort()).toEqual(["author", "content", "createdAt", "id"]);
    expect(Object.keys(comment!.author).sort()).toEqual(["id", "name", "profileUrl"]);
    const json = JSON.stringify(comment);
    for (const secret of ["jane@qc.cuny.edu", "Private bio", "studentId", "passwordHash"]) {
      expect(json).not.toContain(secret);
    }
  });

  it("returns an empty list for a post with no comments", async () => {
    expect(await comments.listComments("post")).toEqual([]);
  });

  it("returns null for an unknown post", async () => {
    expect(await comments.listComments("no-such-post")).toBeNull();
  });
});
