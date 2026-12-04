import { prisma } from "@project/db";
import type { CreatePostInput } from "../schemas/post";
import { authorSelect, toAuthor } from "./author";

export function listPosts(userId: string) {
  return prisma.post.findMany({ where: { studentId: userId }, orderBy: { createdAt: "desc" } });
}

export function createPost(userId: string, input: CreatePostInput) {
  return prisma.post.create({ data: { studentId: userId, ...input } });
}

// Everyone's posts, for the feed (docs/specs/posts/feed.md). The author's
// name is the only student data; userId is only used for likedByMe.
export async function listFeed(userId: string) {
  const posts = await prisma.post.findMany({
    select: {
      id: true, title: true, content: true, createdAt: true,
      ...authorSelect,
      _count: { select: { likes: true, comments: true } },
      likes: { where: { studentId: userId }, select: { postId: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return posts.map(({ student, _count, likes, ...post }) => ({
    ...post,
    author: toAuthor(student),
    likeCount: _count.likes,
    commentCount: _count.comments,
    likedByMe: likes.length > 0,
  }));
}
