import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "../../apps/web/app/api/posts/route";

const { currentUserId, listPosts, info } = vi.hoisted(() => ({
  currentUserId: vi.fn(),
  listPosts: vi.fn(),
  info: vi.fn(),
}));

vi.mock("../../packages/auth/src/index", () => ({ currentUserId }));
vi.mock("../../packages/domain/src/index", () => ({ listPosts }));
vi.mock("../../packages/log/src/index", () => ({ log: { info } }));

const userId = "student-1";
const post = { id: "post-1", title: "Study group", content: "Meet at the library" };

beforeEach(() => {
  vi.resetAllMocks();
  currentUserId.mockResolvedValue(userId);
});

describe("GET /api/posts logging", () => {
  it.each([
    { label: "a populated list", posts: [post, { ...post, id: "post-2" }], count: 2 },
    { label: "an empty list", posts: [], count: 0 },
  ])("logs the user and count for $label without logging post contents", async ({ posts, count }) => {
    listPosts.mockResolvedValue(posts);

    const response = await GET();

    expect(listPosts).toHaveBeenCalledWith(userId);
    expect(info.mock.calls).toEqual([[{ userId, count }, "posts listed"]]);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ post: posts });
  });

  it("does not log a successful listing for an unauthenticated request", async () => {
    currentUserId.mockResolvedValue(null);

    expect((await GET()).status).toBe(401);
    expect(listPosts).not.toHaveBeenCalled();
    expect(info).not.toHaveBeenCalled();
  });

  it("does not log a successful listing when the query fails", async () => {
    const error = new Error("listPosts failed");
    listPosts.mockRejectedValue(error);

    await expect(GET()).rejects.toBe(error);
    expect(info).not.toHaveBeenCalled();
  });
});
