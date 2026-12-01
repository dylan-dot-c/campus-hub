-- Optional photo on a post: the blob name only; the bytes live in blob storage (ADR-0006).
-- Nullable, so existing posts stay valid with no photo.
ALTER TABLE "Post" ADD COLUMN "photo" TEXT;
