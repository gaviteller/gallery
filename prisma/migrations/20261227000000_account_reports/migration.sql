-- Deleting an account, reports on things other than posts, and reviewed ratings. Additive only.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "deletionRequestedAt" TIMESTAMP(3);
CREATE INDEX IF NOT EXISTS "User_deletionRequestedAt_idx" ON "User"("deletionRequestedAt");

ALTER TABLE "Commission" ADD COLUMN IF NOT EXISTS "ratingReviewedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "ContentReport" (
  "id" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "reportedUserId" TEXT NOT NULL,
  "reporterId" TEXT,
  "reason" "ReportReason" NOT NULL,
  "notes" TEXT,
  "snapshot" JSONB NOT NULL,
  "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3),
  CONSTRAINT "ContentReport_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ContentReport_targetType_targetId_reporterId_key" ON "ContentReport"("targetType", "targetId", "reporterId");
CREATE INDEX IF NOT EXISTS "ContentReport_status_idx" ON "ContentReport"("status");
CREATE INDEX IF NOT EXISTS "ContentReport_reportedUserId_idx" ON "ContentReport"("reportedUserId");
