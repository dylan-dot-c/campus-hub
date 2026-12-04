import { currentUserId } from "@project/auth";
import { Post, PostPhoto, listPosts, createPost, setPostPhoto, discardPost } from "@project/domain";
import { MAX_ATTACHMENT_BYTES, storageAvailable, uploadAttachment } from "@project/services";
import { log } from "@project/log";


export const dynamic = "force-dynamic";

const error = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

const unauthenticated = () => error(401, "UNAUTHENTICATED", "Sign in first");

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return unauthenticated();

  const post = await listPosts(userId);
  log.info({ userId, count: post.length }, "posts listed");
  return Response.json({ post });
}

// Reads the body as JSON (title, content) or multipart form data (title,
// content, optional photo file). A file input left empty sends a 0-byte
// unnamed file; that counts as no photo.
async function readBody(req: Request): Promise<{ fields: unknown; photo: File | null } | null> {
  const type = req.headers.get("content-type") ?? "";
  try {
    if (type.startsWith("multipart/form-data")) {
      const form = await req.formData();
      const photo = form.get("photo");
      return {
        fields: { title: form.get("title") ?? undefined, content: form.get("content") ?? undefined },
        photo: photo instanceof File && (photo.size > 0 || photo.name !== "") ? photo : null,
      };
    }
    return { fields: await req.json(), photo: null };
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return unauthenticated();

  // Refuse an oversized request before reading it into memory. The 100 KB
  // margin covers the title, content and multipart boundaries; the per-file
  // PostPhoto check below is still the exact limit. A missing Content-Length
  // counts as 0 and falls through to that check.
  const size = Number(req.headers.get("content-length") ?? 0);
  if (size > MAX_ATTACHMENT_BYTES + 100_000) {
    return error(413, "TOO_LARGE", "Upload is too large.");
  }

  const body = await readBody(req);
  if (!body) return error(400, "BAD_JSON", "Body must be valid JSON or form data");

  const parsed = Post.safeParse(body.fields);
  if (!parsed.success) return error(400, "VALIDATION", parsed.error.issues[0]?.message ?? "Invalid input");

  const { photo } = body;
  if (photo) {
    const checked = PostPhoto(MAX_ATTACHMENT_BYTES).safeParse({ type: photo.type, size: photo.size });
    if (!checked.success) return error(400, "VALIDATION", checked.error.issues[0]!.message);
    // check before writing anything, so an unreachable store saves no post
    if (!(await storageAvailable())) {
      return error(503, "STORAGE_UNAVAILABLE", "Photo storage is unavailable. Try again later, or post without a photo.");
    }
  }

  const post = await createPost(userId, parsed.data);
  if (!photo) return Response.json({ post }, { status: 201 });

  try {
    const name = await uploadAttachment(post.id, photo.name, photo.type, await photo.arrayBuffer());
    const saved = await setPostPhoto(userId, post.id, name);
    return Response.json({ post: saved }, { status: 201 });
  } catch {
    // the post must not exist without the photo the student chose
    await discardPost(userId, post.id).catch(() => {});
    return error(503, "STORAGE_UNAVAILABLE", "Couldn't save the photo. Try again later, or post without a photo.");
  }
}
