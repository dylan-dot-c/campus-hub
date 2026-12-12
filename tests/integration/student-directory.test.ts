import { beforeAll, describe, expect, it } from "vitest";

type PrismaClient = import("@project/db").PrismaClient;
let prisma: PrismaClient;
let listDirectoryStudents: typeof import("../../packages/domain/src/queries/students").listDirectoryStudents;

beforeAll(async () => {
  process.env.PGLITE_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  prisma = (await import("@project/db")).prisma;
  ({ listDirectoryStudents } = await import("../../packages/domain/src/queries/students"));

  await prisma.college.createMany({
    data: [
      { id: "directory-qc", name: "Queens College", borough: "Queens" },
      { id: "directory-bmcc", name: "Borough of Manhattan Community College", borough: "Manhattan" },
    ],
  });
  await prisma.student.createMany({
    data: [
      { id: "directory-zoe", email: "zoe@cuny.edu", passwordHash: "secret-zoe" },
      { id: "directory-ana", email: "ana@cuny.edu", passwordHash: "secret-ana" },
      { id: "directory-maya", email: "maya@cuny.edu", passwordHash: "secret-maya" },
    ],
  });
  await prisma.profile.createMany({
    data: [
      { studentId: "directory-zoe", name: "Zoe Li", profileUrl: "https://example.test/zoe.jpg", description: "A long bio that should be clipped in the UI.", collegeId: "directory-bmcc" },
      { studentId: "directory-ana", name: "Ana Ruiz", description: "Hello classmates.", collegeId: "directory-qc" },
      { studentId: "directory-maya", name: null, description: null },
    ],
  });
}, 30000);

describe("student directory query", () => {
  it("lists profiles alphabetically with only directory fields", async () => {
    const students = await listDirectoryStudents();
    const directory = students.filter((student) => student.studentId.startsWith("directory-"));

    expect(directory.map((student) => student.name)).toEqual(["Ana Ruiz", "Zoe Li", null]);
    expect(directory[0]).toEqual({
      studentId: "directory-ana",
      name: "Ana Ruiz",
      profileUrl: null,
      description: "Hello classmates.",
      college: { name: "Queens College" },
    });
    expect(Object.keys(directory[0]!).sort()).toEqual(["college", "description", "name", "profileUrl", "studentId"]);
    expect(Object.keys(directory[0]!.college!)).toEqual(["name"]);

    const serialized = JSON.stringify(directory);
    expect(directory.find((student) => student.studentId === "directory-zoe")?.profileUrl)
      .toBe("https://example.test/zoe.jpg");
    for (const privateValue of ["@cuny.edu", "secret-", "passwordHash", "github", "borough"]) {
      expect(serialized).not.toContain(privateValue);
    }
  });

  it("filters profiles by college ID", async () => {
    const students = await listDirectoryStudents("directory-qc");
    expect(students.map((student) => student.studentId)).toEqual(["directory-ana"]);
    expect(students[0]?.college?.name).toBe("Queens College");
  });

  it("returns no profiles for an unmatched college ID", async () => {
    expect(await listDirectoryStudents("unknown-college")).toEqual([]);
  });
});
