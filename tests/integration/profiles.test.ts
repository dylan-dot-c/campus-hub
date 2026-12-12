import { beforeAll, describe, expect, it, vi } from "vitest";

const identity = vi.hoisted(() => ({ id: "profile-owner" }));
vi.mock("../../packages/auth/src/current-user", () => ({ currentUserId: async () => identity.id }));
vi.mock("../../apps/web/node_modules/next/cache.js", () => ({ revalidatePath: vi.fn() }));

type PrismaClient = import("@project/db").PrismaClient;
let prisma: PrismaClient;
let patch: typeof import("../../apps/web/app/api/profiles/me/route").PATCH;
let getProfile: typeof import("../../packages/domain/src/queries/profiles").getProfile;
let getPublicProfile: typeof import("../../packages/domain/src/queries/profiles").getPublicProfile;
let getProfileAvatar: typeof import("../../packages/domain/src/queries/profiles").getProfileAvatar;
let listPosts: typeof import("../../packages/domain/src/queries/posts").listPosts;

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@project/db")).prisma;
  ({ getProfile } = await import("../../packages/domain/src/queries/profiles"));
  ({ getPublicProfile } = await import("../../packages/domain/src/queries/profiles"));
  ({ getProfileAvatar } = await import("../../packages/domain/src/queries/profiles"));
  ({ listPosts } = await import("../../packages/domain/src/queries/posts"));
  ({ PATCH: patch } = await import("../../apps/web/app/api/profiles/me/route"));
  await prisma.student.create({ data: { id: "profile-owner", email: "owner@cuny.edu", passwordHash: "test", profile: { create: { profileUrl: "https://example.test/avatar" } } } });
  await prisma.student.create({ data: { id: "profile-other", email: "other@cuny.edu", passwordHash: "test", profile: { create: { description: "Private edits" } } } });
  await prisma.college.create({ data: { id: "profile-college", name: "Test college" } });
}, 30000);

const request = (body: unknown) => new Request("http://localhost/api/profiles/me", {
  method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

describe("profile editing endpoint", () => {
  it("persists all fields for the current student without adding a profile", async () => {
    identity.id = "profile-owner";
    const response = await patch(request({ name: " Ana Ruiz ", description: " Updated ", linkedin: "https://linkedin.com/in/ana", github: "https://github.com/ana", profileUrl: "https://example.test/avatar", collegeId: "profile-college" }));
    expect(response.status).toBe(200);
    expect(await getProfile(identity.id)).toMatchObject({ name: "Ana Ruiz", description: "Updated", linkedin: "https://linkedin.com/in/ana", github: "https://github.com/ana", profileUrl: "https://example.test/avatar", collegeId: "profile-college" });
    expect(await prisma.profile.count()).toBe(2);
    expect((await getProfile("profile-other"))?.description).toBe("Private edits");
    expect(await response.json()).not.toHaveProperty("profile.student");
  });
  it("clears supplied fields and preserves omitted ones", async () => {
    identity.id = "profile-owner";
    await patch(request({ description: "Keep", github: "https://github.com/ana" }));
    const response = await patch(request({ github: "", collegeId: null }));
    expect(response.status).toBe(200);
    expect(await getProfile(identity.id)).toMatchObject({ description: "Keep", github: null, collegeId: null });
  });
  it("rejects identity injection and invalid URLs without writing", async () => {
    identity.id = "profile-owner";
    for (const body of [{ studentId: "profile-other", description: "Hacked" }, { github: "bad" }]) {
      const response = await patch(request(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ error: { code: "VALIDATION" } });
    }
    expect((await getProfile("profile-other"))?.description).toBe("Private edits");
  });
  it("maps malformed JSON", async () => {
    identity.id = "profile-owner";
    const response = await patch(new Request("http://localhost/api/profiles/me", { method: "PATCH", body: "{" }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: "BAD_JSON" } });
  });
  it("rejects unknown colleges without partially saving", async () => {
    identity.id = "profile-owner";
    const before = await getProfile(identity.id);
    const response = await patch(request({ description: "Must not save", collegeId: "missing" }));
    expect(response.status).toBe(404);
    expect(await getProfile(identity.id)).toEqual(before);
  });
  it("returns 404 for a missing current profile without touching another student", async () => {
    identity.id = "missing";
    const response = await patch(request({ description: "Must not save" }));
    expect(response.status).toBe(404);
    expect((await getProfile("profile-other"))?.description).toBe("Private edits");
  });
  it("rejects missing identity", async () => {
    identity.id = "";
    expect((await patch(request({ description: "No" }))).status).toBe(401);
  });
  it("does not expose unexpected database errors", async () => {
    identity.id = "profile-owner";
    const spy = vi.spyOn(prisma.profile, "update").mockRejectedValueOnce(new Error("secret database detail"));
    try {
      const response = await patch(request({ description: "No" }));
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: { code: "INTERNAL_ERROR", message: "Could not save profile. Try again." } });
    } finally { spy.mockRestore(); }
  });
});

describe("public profile queries", () => {
  it("reads only the current profile photo for the signed-in header", async () => {
    const avatar = await getProfileAvatar("profile-owner");
    expect(avatar).toEqual({ profileUrl: "https://example.test/avatar" });
    expect(Object.keys(avatar!)).toEqual(["profileUrl"]);
    expect(await getProfileAvatar("missing-profile")).toBeNull();
  });

  it("returns only public profile fields by student id", async () => {
    const profile = await getPublicProfile("profile-other");
    expect(profile).toMatchObject({ studentId: "profile-other", description: "Private edits" });
    expect(Object.keys(profile!).sort()).toEqual(["collegeId", "description", "github", "linkedin", "name", "profileUrl", "studentId"]);
    expect(JSON.stringify(profile)).not.toMatch(/email|passwordHash|createdAt|updatedAt/);
  });

  it("returns null for an unknown profile id", async () => {
    expect(await getPublicProfile("unknown-profile")).toBeNull();
  });

  it("lists only posts belonging to the requested profile id", async () => {
    await prisma.post.createMany({ data: [
      { studentId: "profile-owner", title: "Owner post", content: "" },
      { studentId: "profile-other", title: "Other post", content: "" },
    ] });
    expect((await listPosts("profile-owner")).map((post) => post.title)).toEqual(["Owner post"]);
    expect((await listPosts("profile-other")).map((post) => post.title)).toEqual(["Other post"]);
  });
});
