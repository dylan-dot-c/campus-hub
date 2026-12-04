import { currentUserId } from "@project/auth";
import { likePost, unlikePost } from "@project/domain";

// docs/specs/posts/likes-comments.md — PUT likes, DELETE unlikes; both are
// safe to repeat. The liker is always the signed-in student.

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const error = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

async function handle(like: typeof likePost, { params }: Context) {
  try {
    const userId = await currentUserId();
    if (!userId) return error(401, "UNAUTHENTICATED", "Sign in first");
    const { id } = await params;
    const result = await like(userId, id);
    if (!result) return error(404, "NOT_FOUND", "Post not found");
    return Response.json(result);
  } catch (cause) {
    // the post was deleted between the check and the write
    if ((cause as { code?: string })?.code === "P2003") return error(404, "NOT_FOUND", "Post not found");
    return error(500, "INTERNAL_ERROR", "Couldn't save your like. Try again.");
  }
}

export function PUT(_req: Request, context: Context) {
  return handle(likePost, context);
}

export function DELETE(_req: Request, context: Context) {
  return handle(unlikePost, context);
}
