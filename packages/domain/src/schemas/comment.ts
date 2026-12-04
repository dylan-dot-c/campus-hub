import { z } from "zod";

// strict: studentId and postId come from the session and the URL, never the body
export const CreateComment = z.object({
  content: z.string().trim().min(1, "Comment can't be empty.").max(500, "Comments can be at most 500 characters."),
}).strict();

export type CreateCommentInput = z.infer<typeof CreateComment>;
