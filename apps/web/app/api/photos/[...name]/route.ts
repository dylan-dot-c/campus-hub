import { currentUserId } from "@project/auth";
import { isPostPhoto } from "@project/domain";
import { downloadAttachment } from "@project/services";

// docs/specs/posts/posts.md — sends a post photo back to a signed-in student.
// The blob name is "<postId>/<file>", so the route is a catch-all.

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ name: string[] }> };

const error = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

const notFound = () => error(404, "NOT_FOUND", "Photo not found");

export async function GET(_req: Request, { params }: Context) {
  try {
    const userId = await currentUserId();
    if (!userId) return error(401, "UNAUTHENTICATED", "Sign in first");

    const name = (await params).name.join("/");
    // only names saved on a post; any other blob is "not found"
    if (!(await isPostPhoto(name))) return notFound();

    const photo = await downloadAttachment(name);
    if (!photo) return notFound();

    // new Uint8Array(...) gives the plain ArrayBuffer-backed view Response's types expect
    return new Response(new Uint8Array(photo.data), {
      headers: {
        "Content-Type": photo.contentType,
        "Content-Length": String(photo.data.byteLength),
        // never let the browser guess a different type (e.g. HTML)
        "X-Content-Type-Options": "nosniff",
        // signed-in only: no shared cache may keep it, and the browser must
        // not either, so a photo isn't readable from cache after sign-out
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return error(500, "INTERNAL_ERROR", "Couldn't load the photo. Try again.");
  }
}
