/**
 * NIGHTLY JOB — erases accounts whose owner deleted them more than 30 days ago and
 * hasn't signed in since. The rules are in server/lib/account-deletion.ts. Runs daily (see vercel.json).
 */
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { logError } from "@/lib/error-log"
import { isAuthorizedCronRequest } from "@/lib/cron"
import { DELETION_GRACE_DAYS, eraseAccount } from "@/server/lib/account-deletion"

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const due = await prisma.user.findMany({
    where: {
      deletionRequestedAt: { lt: new Date(Date.now() - DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000) },
      // Accounts already emptied have no email or username left.
      OR: [{ email: { not: null } }, { username: { not: null } }],
    },
    orderBy: { deletionRequestedAt: "asc" },
    select: { id: true },
  })

  const summary: Record<string, number> = {}
  for (const { id } of due) {
    let result: string
    try {
      result = await eraseAccount(prisma, id)
    } catch (err) {
      // One account failing must not stop the others; it is tried again tomorrow.
      result = "failed"
      const error = err instanceof Error ? err : new Error(String(err))
      await logError({ source: "server", message: `Erasing an account failed: ${error.message}`, stack: error.stack, path: "/api/cron/erase-accounts" })
    }
    summary[result] = (summary[result] ?? 0) + 1
  }
  return NextResponse.json(summary)
}
