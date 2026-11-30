import { currentUserId } from "@project/auth";
import { CreateComment, createComment, listComments } from "@project/domain";

// docs/specs/posts/likes-comments.md — any signed-in student can read and
// write comments on any post. The author is always the signed-in student.

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const error = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

const notFound = () => error(404, "NOT_FOUND", "Post not found");

export async function GET(_req: Request, { params }: Context) {
  try {
    const userId = await currentUserId();
    if (!userId) return error(401, "UNAUTHENTICATED", "Sign in first");
    const { id } = await params;
    const comments = await listComments(id);
    if (!comments) return notFound();
    return Response.json({ comments });
  } catch {
    return error(500, "INTERNAL_ERROR", "Couldn't load comments. Try again.");
  }
}

export async function POST(req: Request, { params }: Context) {
  try {
    const userId = await currentUserId();
    if (!userId) return error(401, "UNAUTHENTICATED", "Sign in first");

    let body: unknown;
    try { body = await req.json(); }
    catch { return error(400, "BAD_JSON", "Body must be valid JSON"); }

    const parsed = CreateComment.safeParse(body);
    if (!parsed.success) return error(400, "VALIDATION", parsed.error.issues[0]?.message ?? "Invalid input");

    const { id } = await params;
    const comment = await createComment(userId, id, parsed.data);
    if (!comment) return notFound();
    return Response.json({ comment }, { status: 201 });
  } catch (cause) {
    // the post was deleted between the check and the write
    if ((cause as { code?: string })?.code === "P2003") return notFound();
    return error(500, "INTERNAL_ERROR", "Couldn't save your comment. Try again.");
  }
}
