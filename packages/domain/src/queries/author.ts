// How a post's or comment's author is shown to other students
// (docs/specs/posts/likes-comments.md): the profile name only, never the
// student's id or email.

export const AUTHOR_FALLBACK_NAME = "CUNY student";

// use inside a `select` on Post or Comment
export const authorSelect = {
  student: { select: { profile: { select: { name: true } } } },
} as const;

export function toAuthor(student: { profile: { name: string | null } | null }) {
  return { name: student.profile?.name?.trim() || AUTHOR_FALLBACK_NAME };
}
