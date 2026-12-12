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
      { id: "priya", email: "priya@lehman.cuny.edu", passwordHash: "x" },
    ],
  });
  // Jane has a name, Sam has a profile with no name, Priya has no profile at all
  await prisma.profile.createMany({
    data: [
      { studentId: "jane", name: "Jane Doe", description: "Private bio", github: "https://github.com/jane", profileUrl: "https://example.test/jane.png" },
      { studentId: "sam" },
    ],
  });
}, 30000);

beforeEach(async () => {
  await prisma.post.deleteMany(); // likes and comments cascade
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
    expect((await listFeed("jane")).map((p) => p.title)).toEqual(["Sam new", "Jane mid", "Jane old"]);
  });

  it("returns the post fields plus author name, counts and likedByMe — no other student data", async () => {
    await prisma.post.create({ data: { studentId: "jane", title: "Hi", content: "There" } });
    const [post] = await listFeed("sam");
    expect(Object.keys(post!).sort()).toEqual([
      "author", "commentCount", "content", "createdAt", "id", "likeCount", "likedByMe", "photoUrl", "title",
    ]);
    expect(post!.author).toEqual({ id: "jane", name: "Jane Doe", profileUrl: "https://example.test/jane.png" });
    const json = JSON.stringify(post);
    for (const secret of ["jane@qc.cuny.edu", "Private bio", "github.com/jane", "studentId", "passwordHash"]) {
      expect(json).not.toContain(secret);
    }
  });

  it("shows the fallback name for a blank name or a missing profile", async () => {
    await prisma.post.createMany({
      data: [
        { studentId: "sam", title: "Sam", content: "", createdAt: at(1) },
        { studentId: "priya", title: "Priya", content: "", createdAt: at(2) },
      ],
    });
    expect((await listFeed("jane")).map((p) => p.author.name)).toEqual(["CUNY student", "CUNY student"]);
  });

  it("counts likes and comments per post, and likedByMe is per student", async () => {
    const liked = await prisma.post.create({ data: { studentId: "jane", title: "Liked", content: "", createdAt: at(2) } });
    await prisma.post.create({ data: { studentId: "jane", title: "Quiet", content: "", createdAt: at(1) } });
    await prisma.like.createMany({ data: [{ studentId: "sam", postId: liked.id }, { studentId: "priya", postId: liked.id }] });
    await prisma.comment.createMany({
      data: [
        { studentId: "sam", postId: liked.id, content: "One" },
        { studentId: "sam", postId: liked.id, content: "Two" },
        { studentId: "jane", postId: liked.id, content: "Three" },
      ],
    });

    const pick = (feed: Awaited<ReturnType<typeof listFeed>>) =>
      feed.map(({ title, likeCount, commentCount, likedByMe }) => ({ title, likeCount, commentCount, likedByMe }));

    expect(pick(await listFeed("sam"))).toEqual([
      { title: "Liked", likeCount: 2, commentCount: 3, likedByMe: true },
      { title: "Quiet", likeCount: 0, commentCount: 0, likedByMe: false },
    ]);
    expect((await listFeed("jane"))[0]!.likedByMe).toBe(false);
  });

  it("returns at most the 50 newest posts", async () => {
    await prisma.post.createMany({
      data: Array.from({ length: 51 }, (_, i) => ({
        studentId: "sam", title: `Post ${i}`, content: "", createdAt: at(i),
      })),
    });
    const feed = await listFeed("jane");
    expect(feed).toHaveLength(50);
    expect(feed[0]!.title).toBe("Post 50");
    expect(feed.map((p) => p.title)).not.toContain("Post 0");
  });

  it("returns an empty list when there are no posts", async () => {
    expect(await listFeed("jane")).toEqual([]);
  });
});
