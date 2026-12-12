import Link from "next/link";
import { redirect } from "next/navigation";
import { UserCircleIcon } from "@phosphor-icons/react/ssr";
import { currentUserId } from "@project/auth";
import { listColleges, listDirectoryStudents } from "@project/domain";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ college?: string | string[] }>;
};

export default async function StudentsPage({ searchParams }: PageProps) {
  const userId = await currentUserId();
  if (!userId) redirect("/auth/login");

  const [{ college: requestedCollege }, colleges] = await Promise.all([
    searchParams,
    listColleges(),
  ]);
  const collegeId = Array.isArray(requestedCollege)
    ? requestedCollege[0]
    : requestedCollege;
  const selectedCollegeId = colleges.some((college) => college.id === collegeId)
    ? collegeId
    : "";
  const students = await listDirectoryStudents(selectedCollegeId || undefined);

  return (
    <main className="space-y-5">
      <header className="space-y-4">
        <h1 className="text-2xl text-secondary md:text-3xl">Students</h1>
        <form
          action="/students"
          method="get"
          className="flex flex-wrap items-end gap-3 rounded-lg border bg-card p-4"
        >
          <div className="min-w-52 space-y-1.5">
            <label htmlFor="college" className="block text-sm font-semibold">
              Filter by college
            </label>
            <select
              id="college"
              name="college"
              defaultValue={selectedCollegeId}
              className="h-10 w-full min-w-0 rounded-md border border-input bg-card py-1 pr-8 pl-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
            >
              <option value="">All colleges</option>
              {colleges.map((college) => (
                <option key={college.id} value={college.id}>
                  {college.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-full border border-border bg-background px-3 text-sm font-semibold hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            Filter
          </button>
        </form>
      </header>

      {students.length === 0 ? (
        <p className="rounded-lg border border-dashed bg-card px-4 py-8 text-center text-sm text-muted-foreground">
          No students found.
        </p>
      ) : (
        <ul
          aria-label="Students"
          className="grid items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {students.map((student) => (
            <li key={student.studentId} className="min-w-0">
              <article className="flex h-full min-h-28 min-w-0 items-center gap-3 rounded-lg border bg-card p-4">
                <Link
                  href={`/profile/${student.studentId}`}
                  aria-label={`${student.name?.trim() || "CUNY student"}'s profile`}
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  {student.profileUrl ? (
                    <img
                      src={student.profileUrl}
                      alt=""
                      className="w-9 h-9 rounded-full object-contain"
                    />
                  ) : (
                    <UserCircleIcon
                      aria-hidden="true"
                      className="size-6"
                      weight="duotone"
                    />
                  )}
                </Link>
                <div className="min-w-0 flex-1 space-y-1">
                  <Link
                    href={`/profile/${student.studentId}`}
                    className="block truncate font-semibold text-secondary hover:underline"
                  >
                    {student.name?.trim() || "CUNY student"}
                  </Link>
                  <p className="truncate text-sm text-muted-foreground">
                    {student.college?.name || "College not set"}
                  </p>
                  <p
                    title={student.description ?? undefined}
                    className="truncate text-sm text-muted-foreground"
                  >
                    {student.description?.trim() || "No description yet"}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
