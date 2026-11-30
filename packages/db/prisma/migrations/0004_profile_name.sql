-- Display name shown on /profile. Nullable, so existing profiles stay valid.
ALTER TABLE "Profile" ADD COLUMN "name" TEXT;
