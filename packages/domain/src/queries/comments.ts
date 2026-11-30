import { prisma } from "@project/db";
import { CreateComment, type CreateCommentInput } from "../schemas/comment";
import { authorSelect, toAuthor } from "./author";

// Comments are readable by every signed-in student, with the author's name
// only (docs/specs/posts/likes-comments.md). Both functions return null when
// the post doesn't exist; the route turns that into 404.

const commentSelect = { id: true, content: true, createdAt: true, ...authorSelect } as const;

function toComment({ student, ...comment }: { id: string; content: string; createdAt: Date; student: Parameters<typeof toAuthor>[0] }) {
  return { ...comment, author: toAuthor(student) };
}

export async function listComments(postId: string) {
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      comments: { select: commentSelect, orderBy: [{ createdAt: "asc" }, { id: "asc" }] },
    },
  });
  return post ? post.comments.map(toComment) : null;
}

export async function createComment(studentId: string, postId: string, input: CreateCommentInput) {
  // parse again here so no caller can skip trim / empty / 500-char rules
  const { content } = CreateComment.parse(input);
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } });
  if (!post) return null;
  const comment = await prisma.comment.create({
    data: { studentId, postId, content },
    select: commentSelect,
  });
  return toComment(comment);
}
