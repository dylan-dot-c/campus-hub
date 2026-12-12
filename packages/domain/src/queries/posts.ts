import { prisma } from "@project/db";
import type { CreatePostInput } from "../schemas/post";
import { authorSelect, toAuthor } from "./author";

export function listPosts(userId: string) {
  return prisma.post.findMany({ where: { studentId: userId }, orderBy: { createdAt: "desc" } });
}

export const listProfilePosts = listPosts;

export function createPost(userId: string, input: CreatePostInput) {
  return prisma.post.create({ data: { studentId: userId, ...input } });
}

// Saves the blob name after the upload. Scoped by owner, so only the
// student who created the post can set its photo.
export function setPostPhoto(userId: string, postId: string, photo: string) {
  return prisma.post.update({ where: { id: postId, studentId: userId }, data: { photo } });
}

// Undoes createPost when the photo upload fails, so no half-saved post is
// left behind. Not a user-facing delete (there is no delete spec yet).
export function discardPost(userId: string, postId: string) {
  return prisma.post.deleteMany({ where: { id: postId, studentId: userId } });
}

// true only for a blob name that is some post's photo, so GET /api/photos
// can't be used to read any other blob in the container
export async function isPostPhoto(name: string) {
  return (await prisma.post.findFirst({ where: { photo: name }, select: { id: true } })) !== null;
}

// "/api/photos/<postId>/<file>" for a stored blob name, or null
export function photoUrl(photo: string | null) {
  return photo ? `/api/photos/${photo.split("/").map(encodeURIComponent).join("/")}` : null;
}

// Everyone's posts, for the feed (docs/specs/posts/feed.md). The author's
// name is the only student data; userId is only used for likedByMe.
export async function listFeed(userId: string) {
  const posts = await prisma.post.findMany({
    select: {
      id: true, title: true, content: true, createdAt: true, photo: true,
      ...authorSelect,
      _count: { select: { likes: true, comments: true } },
      likes: { where: { studentId: userId }, select: { postId: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return posts.map(({ student, _count, likes, photo, ...post }) => ({
    ...post,
    photoUrl: photoUrl(photo),
    author: toAuthor(student),
    likeCount: _count.likes,
    commentCount: _count.comments,
    likedByMe: likes.length > 0,
  }));
}
