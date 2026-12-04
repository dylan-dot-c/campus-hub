import { currentUserId } from "@project/auth";
import { listFeed } from "@project/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Sign in first" } },
      { status: 401 }
    );
  }

  const posts = await listFeed(userId);
  return Response.json({ posts });
}
