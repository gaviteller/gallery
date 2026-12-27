-- Moderation tickets, and a "Nudity / Sexual Content" report reason. Additive only.
ALTER TYPE "ReportReason" ADD VALUE IF NOT EXISTS 'NUDITY';

CREATE TABLE IF NOT EXISTS "ModerationTicket" (
  "id" TEXT NOT NULL,
  "number" SERIAL NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "ownerId" TEXT,
  "contentText" TEXT,
  "aiView" TEXT,
  "openedBy" TEXT NOT NULL,
  "reportReasons" "ReportReason"[],
  "decision" TEXT NOT NULL,
  "decisionReason" "ReportReason" NOT NULL,
  "decisionNote" TEXT NOT NULL,
  "decidedById" TEXT,
  "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "appealId" TEXT,
  "appealText" TEXT,
  "answer" TEXT,
  "answerReason" TEXT,
  "answerNote" TEXT,
  "answeredById" TEXT,
  "answeredAt" TIMESTAMP(3),
  "teaches" BOOLEAN NOT NULL DEFAULT true,
  "ownerEmailedAt" TIMESTAMP(3),
  CONSTRAINT "ModerationTicket_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ModerationTicket_number_key" ON "ModerationTicket"("number");
CREATE UNIQUE INDEX IF NOT EXISTS "ModerationTicket_appealId_key" ON "ModerationTicket"("appealId");
CREATE INDEX IF NOT EXISTS "ModerationTicket_targetType_targetId_idx" ON "ModerationTicket"("targetType", "targetId");
CREATE INDEX IF NOT EXISTS "ModerationTicket_decisionReason_idx" ON "ModerationTicket"("decisionReason");
CREATE INDEX IF NOT EXISTS "ModerationTicket_ownerId_idx" ON "ModerationTicket"("ownerId");
CREATE INDEX IF NOT EXISTS "ModerationTicket_decidedAt_idx" ON "ModerationTicket"("decidedAt");
