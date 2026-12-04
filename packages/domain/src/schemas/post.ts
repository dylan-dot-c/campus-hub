import { z } from "zod";

export const Post = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  content: z.string().trim().max(5000, "Max Limit Reached"),
});

export type CreatePostInput = z.infer<typeof Post>;

// An optional photo on a new post (docs/specs/posts/posts.md). The size limit
// is passed in so it always matches MAX_ATTACHMENT_BYTES in services/storage.ts.
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const PHOTO_ERROR = "Photo must be a JPG, PNG or WebP under 5 MB.";

export function PostPhoto(maxBytes: number) {
  return z.object({
    type: z.enum(PHOTO_TYPES, { message: PHOTO_ERROR }),
    size: z.number().int().min(1, PHOTO_ERROR).max(maxBytes, PHOTO_ERROR),
  });
}

