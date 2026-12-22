/**
 * CRASH TRACKING — saves unexpected errors to the ErrorLog table so the team can see
 * them in admin → Errors. Called from:
 *  - instrumentation.ts       errors while rendering pages / API routes (server)
 *  - app/api/trpc/[trpc]      unexpected errors inside tRPC procedures (server)
 *  - app/api/client-error     errors in people's browsers (sent by components/ErrorReporter)
 *
 * Never throws: logging a crash must not cause another one. If the same error happens
 * again on the same page within a day, the existing row's count goes up instead.
 */
import { prisma } from "@/lib/prisma"

const MAX_MESSAGE = 500
const MAX_STACK = 4000
const GROUP_WINDOW_MS = 24 * 60 * 60 * 1000

export type ErrorReport = {
  source: "server" | "browser"
  message: string
  stack?: string | null
  path?: string | null
  userId?: string | null
}

export async function logError(report: ErrorReport): Promise<void> {
  try {
    const message = (report.message || "Unknown error").slice(0, MAX_MESSAGE)
    const path = report.path?.split("?")[0].slice(0, 300) ?? null // drop query strings (may hold personal data)
    const recent = await prisma.errorLog.findFirst({
      where: { source: report.source, message, path, lastSeen: { gte: new Date(Date.now() - GROUP_WINDOW_MS) } },
      select: { id: true },
    })
    if (recent) {
      await prisma.errorLog.update({ where: { id: recent.id }, data: { count: { increment: 1 }, lastSeen: new Date(), resolved: false } })
      return
    }
    await prisma.errorLog.create({
      data: { source: report.source, message, path, stack: report.stack?.slice(0, MAX_STACK) ?? null, userId: report.userId ?? null },
    })
  } catch (err) {
    console.error("[error-log] could not save error:", err)
  }
}
