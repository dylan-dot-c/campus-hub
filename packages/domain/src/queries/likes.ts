import { prisma } from "@project/db";

// Like and unlike are separate and idempotent, not a toggle, so a retried
// request can't flip the like back (docs/specs/posts/likes-comments.md).
// Both return null when the post doesn't exist; the route turns that into 404.

async function postExists(postId: string) {
  return (await prisma.post.findUnique({ where: { id: postId }, select: { id: true } })) !== null;
}

export async function likePost(studentId: string, postId: string) {
  if (!(await postExists(postId))) return null;
  const key = { studentId, postId };
  // the (studentId, postId) primary key makes a second like impossible
  await prisma.like.upsert({ where: { studentId_postId: key }, update: {}, create: key });
  return { liked: true, likeCount: await prisma.like.count({ where: { postId } }) };
}

export async function unlikePost(studentId: string, postId: string) {
  if (!(await postExists(postId))) return null;
  // deleteMany, not delete: unliking a post you haven't liked is not an error
  await prisma.like.deleteMany({ where: { studentId, postId } });
  return { liked: false, likeCount: await prisma.like.count({ where: { postId } }) };
}
