import { describe, it, expect, beforeAll, beforeEach } from "vitest";

// listFeed against in-memory PGlite (see docs/specs/posts/feed.md)

type PrismaClient = import("@project/db").PrismaClient;
let prisma: PrismaClient;
let listFeed: typeof import("../../packages/domain/src/queries/posts").listFeed;

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@project/db")).prisma;
  ({ listFeed } = await import("../../packages/domain/src/queries/posts"));

  await prisma.student.createMany({
    data: [
      { id: "jane", email: "jane@qc.cuny.edu", passwordHash: "x" },
      { id: "sam", email: "sam@baruch.cuny.edu", passwordHash: "x" },
    ],
  });
}, 30000);

beforeEach(async () => {
  await prisma.post.deleteMany();
});

const at = (minute: number) => new Date(Date.UTC(2026, 0, 1, 0, minute));

describe("listFeed", () => {
  it("returns every student's posts, newest first", async () => {
    await prisma.post.createMany({
      data: [
        { studentId: "jane", title: "Jane old", content: "", createdAt: at(1) },
        { studentId: "sam", title: "Sam new", content: "", createdAt: at(3) },
        { studentId: "jane", title: "Jane mid", content: "", createdAt: at(2) },
      ],
    });
    expect((await listFeed()).map((p) => p.title)).toEqual(["Sam new", "Jane mid", "Jane old"]);
  });

  it("returns only id, title, content and createdAt", async () => {
    await prisma.post.create({ data: { studentId: "jane", title: "Hi", content: "There" } });
    const [post] = await listFeed();
    expect(Object.keys(post!).sort()).toEqual(["content", "createdAt", "id", "title"]);
  });

  it("returns at most the 50 newest posts", async () => {
    await prisma.post.createMany({
      data: Array.from({ length: 51 }, (_, i) => ({
        studentId: "sam", title: `Post ${i}`, content: "", createdAt: at(i),
      })),
    });
    const feed = await listFeed();
    expect(feed).toHaveLength(50);
    expect(feed[0]!.title).toBe("Post 50");
    expect(feed.map((p) => p.title)).not.toContain("Post 0");
  });

  it("returns an empty list when there are no posts", async () => {
    expect(await listFeed()).toEqual([]);
  });
});
