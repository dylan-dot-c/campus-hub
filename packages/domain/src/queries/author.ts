// Public identity fields used to link an author to their profile. Never
// select Student.email/passwordHash or other profile fields here.

export const AUTHOR_FALLBACK_NAME = "CUNY student";

// use inside a `select` on Post or Comment
export const authorSelect = {
  student: { select: { id: true, profile: { select: { name: true, profileUrl: true } } } },
} as const;

export function toAuthor(student: { id: string; profile: { name: string | null; profileUrl: string | null } | null }) {
  return {
    id: student.id,
    name: student.profile?.name?.trim() || AUTHOR_FALLBACK_NAME,
    profileUrl: student.profile?.profileUrl ?? null,
  };
}
