-- Settings → Appearance (additive; the live site ignores these columns until deployed)
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "themeMode" TEXT NOT NULL DEFAULT 'seasons';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "themeFixed" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "themeDecorations" BOOLEAN NOT NULL DEFAULT true;
