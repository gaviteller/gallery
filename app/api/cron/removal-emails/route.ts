/**
 * NIGHTLY JOB — tells people by email what the team removed that day: one email per person.
 * (They already got a notification on the site at once.) Runs daily (see vercel.json).
 */
import { NextResponse } from "next/server"
import type { ReportReason } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { EMAIL_IS_ON, sendRemovedEmail } from "@/lib/email"
import { isAuthorizedCronRequest } from "@/lib/cron"

/** Older removals are left alone, so switching email on doesn't send news from weeks ago. */
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000

const WHAT: Record<string, string> = { POST: "image", COMMENT: "comment", LISTING: "listing", STORY: "story", PROFILE: "profile details", DIRECT_MESSAGE: "message", COMMISSION_MESSAGE: "message" }
/** Child safety is never explained to the person. */
const REASONS: Record<ReportReason, string> = {
  SPAM: "Spam", HARASSMENT: "Harassment", HATE_SPEECH: "Hate Speech", NUDITY: "Nudity / Sexual Content", GORE: "Gore / Graphic Violence",
  CSAM: "It broke Gallery's rules", COPYRIGHT: "Copyright Violation", UNLABELLED_AI: "Unlabelled AI-Generated Content", OTHER: "It broke Gallery's rules",
}

export async function GET(request: Request) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!EMAIL_IS_ON) return NextResponse.json({ sent: 0, emailIsOff: true })

  const tickets = await prisma.moderationTicket.findMany({
    where: { decision: "REMOVED", ownerId: { not: null }, ownerEmailedAt: null, answer: null, decidedAt: { gt: new Date(Date.now() - MAX_AGE_MS) } },
    orderBy: { decidedAt: "asc" },
    select: { id: true, ownerId: true, targetType: true, targetId: true, decisionReason: true, decisionNote: true },
  })
  // A post put back the same day needs no email.
  const postIds = tickets.filter((ticket) => ticket.targetType === "POST").map((ticket) => ticket.targetId)
  const backUp = new Set((await prisma.post.findMany({ where: { id: { in: postIds }, status: { not: "REMOVED" } }, select: { id: true } })).map((post) => post.id))
  const due = tickets.filter((ticket) => !backUp.has(ticket.targetId))

  const owners = await prisma.user.findMany({
    where: { id: { in: due.map((ticket) => ticket.ownerId!) }, email: { not: null }, deletionRequestedAt: null },
    select: { id: true, email: true, username: true },
  })
  let sent = 0
  for (const owner of owners) {
    const theirs = due.filter((ticket) => ticket.ownerId === owner.id)
    const went = await sendRemovedEmail(owner.email!, {
      username: owner.username ?? "there",
      removed: theirs.map((ticket) => ({
        what: WHAT[ticket.targetType] ?? "post",
        reason: REASONS[ticket.decisionReason],
        why: ticket.decisionReason === "CSAM" ? null : ticket.decisionNote,
      })),
      canAppeal: theirs.some((ticket) => ticket.targetType === "POST"),
    })
    if (!went) continue // tried again tomorrow
    await prisma.moderationTicket.updateMany({ where: { id: { in: theirs.map((ticket) => ticket.id) } }, data: { ownerEmailedAt: new Date() } })
    sent++
  }
  return NextResponse.json({ sent })
}
