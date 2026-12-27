/**
 * REPORTS — `trpc.report.create`
 *
 * Reports a comment, message, profile or shop listing to the moderators (admin → Reports).
 * Posts have their own report, post.report, because enough reports put a post under review.
 *
 * A copy of what was reported is saved with the report. For a message that is the message
 * and the few around it, never the whole chat.
 */
import { z } from "zod"
import { TRPCError } from "@trpc/server"
import { ReportReason, type Prisma, type PrismaClient } from "@prisma/client"
import { router, protectedProcedure } from "@/lib/trpc"

export const REPORT_TARGETS = ["COMMENT", "DIRECT_MESSAGE", "COMMISSION_MESSAGE", "PROFILE", "LISTING"] as const
type ReportTarget = (typeof REPORT_TARGETS)[number]

/** Messages kept on each side of a reported one. */
const NEARBY_MESSAGES = 3

/** What moderators see. `nearby` is only set for messages, oldest first, and includes the reported one. */
export type ReportSnapshot = {
  text: string | null
  images: string[]
  link: string | null
  postedAt: string
  nearby?: { from: string; text: string; at: string; reported: boolean }[]
}

type Reported = { userId: string; snapshot: ReportSnapshot }

const notFound = () => new TRPCError({ code: "NOT_FOUND", message: "This is no longer here." })

type ChatMessage = { id: string; text: string | null; fileUrl?: string | null; createdAt: Date; sender: { username: string | null } }

/** The reported message with its neighbours, oldest first. `before` arrives newest first. */
function nearby(before: ChatMessage[], reported: ChatMessage, after: ChatMessage[]) {
  return [...before.reverse(), reported, ...after].map((message) => ({
    from: message.sender.username ?? "unknown",
    text: message.text ?? (message.fileUrl ? "(sent a file)" : ""),
    at: message.createdAt.toISOString(),
    reported: message.id === reported.id,
  }))
}

/** Finds the reported thing, checks the reporter can see it, and copies what the moderators need. */
async function loadReported(prisma: PrismaClient, type: ReportTarget, id: string, reporterId: string): Promise<Reported> {
  const sender = { select: { username: true } }

  switch (type) {
    case "COMMENT": {
      const comment = await prisma.comment.findUnique({
        where: { id },
        select: { userId: true, text: true, createdAt: true, hidden: true, post: { select: { id: true, user: { select: { username: true } } } } },
      })
      if (!comment || comment.hidden) throw notFound()
      return { userId: comment.userId, snapshot: { text: comment.text, images: [], link: `/@${comment.post.user.username}/${comment.post.id}`, postedAt: comment.createdAt.toISOString() } }
    }

    case "DIRECT_MESSAGE": {
      const select = { id: true, text: true, createdAt: true, sender } as const
      const message = await prisma.directMessage.findUnique({
        where: { id },
        select: { ...select, senderId: true, hidden: true, conversationId: true, conversation: { select: { participantA: true, participantB: true } } },
      })
      const inChat = message && [message.conversation.participantA, message.conversation.participantB].includes(reporterId)
      if (!message || !inChat || message.hidden) throw notFound()
      const chat = { conversationId: message.conversationId, hidden: false, id: { not: id } }
      const [before, after] = await Promise.all([
        prisma.directMessage.findMany({ where: { ...chat, createdAt: { lte: message.createdAt } }, orderBy: { createdAt: "desc" }, take: NEARBY_MESSAGES, select }),
        prisma.directMessage.findMany({ where: { ...chat, createdAt: { gt: message.createdAt } }, orderBy: { createdAt: "asc" }, take: NEARBY_MESSAGES, select }),
      ])
      return { userId: message.senderId, snapshot: { text: message.text, images: [], link: null, postedAt: message.createdAt.toISOString(), nearby: nearby(before, message, after) } }
    }

    case "COMMISSION_MESSAGE": {
      const select = { id: true, text: true, fileUrl: true, createdAt: true, sender } as const
      const message = await prisma.professionalMessage.findUnique({
        where: { id },
        select: { ...select, senderId: true, hidden: true, isSystem: true, commissionId: true, commission: { select: { buyerId: true, artistId: true } } },
      })
      const inChat = message && [message.commission.buyerId, message.commission.artistId].includes(reporterId)
      if (!message || !inChat || message.hidden || message.isSystem) throw notFound()
      const chat = { commissionId: message.commissionId, hidden: false, isSystem: false, id: { not: id } }
      const [before, after] = await Promise.all([
        prisma.professionalMessage.findMany({ where: { ...chat, createdAt: { lte: message.createdAt } }, orderBy: { createdAt: "desc" }, take: NEARBY_MESSAGES, select }),
        prisma.professionalMessage.findMany({ where: { ...chat, createdAt: { gt: message.createdAt } }, orderBy: { createdAt: "asc" }, take: NEARBY_MESSAGES, select }),
      ])
      return {
        userId: message.senderId,
        snapshot: { text: message.text, images: message.fileUrl ? [message.fileUrl] : [], link: null, postedAt: message.createdAt.toISOString(), nearby: nearby(before, message, after) },
      }
    }

    case "PROFILE": {
      const profile = await prisma.user.findUnique({
        where: { id },
        select: { id: true, username: true, name: true, bio: true, websiteUrl: true, image: true, bannerImage: true, createdAt: true },
      })
      if (!profile?.username) throw notFound()
      return {
        userId: profile.id,
        snapshot: {
          text: [profile.name, profile.bio, profile.websiteUrl].filter(Boolean).join("\n") || null,
          images: [profile.image, profile.bannerImage].filter((image): image is string => !!image),
          link: `/@${profile.username}`,
          postedAt: profile.createdAt.toISOString(),
        },
      }
    }

    case "LISTING": {
      const listing = await prisma.shopItem.findUnique({
        where: { id },
        select: { id: true, userId: true, title: true, description: true, image: true, status: true, createdAt: true, user: { select: { username: true } } },
      })
      if (!listing || listing.status !== "ACTIVE") throw notFound()
      return {
        userId: listing.userId,
        snapshot: { text: [listing.title, listing.description].filter(Boolean).join("\n"), images: [listing.image], link: `/@${listing.user.username}/shop/${listing.id}`, postedAt: listing.createdAt.toISOString() },
      }
    }
  }
}

export const reportRouter = router({
  create: protectedProcedure
    .input(z.object({
      type: z.enum(REPORT_TARGETS),
      id: z.string(),
      reason: z.nativeEnum(ReportReason),
      notes: z.string().trim().max(500).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const reporterId = ctx.session.user.id
      const reported = await loadReported(ctx.prisma, input.type, input.id, reporterId)
      if (reported.userId === reporterId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "You can’t report yourself." })
      }

      // One report per person per thing; a second one fails with P2002.
      try {
        await ctx.prisma.contentReport.create({
          data: {
            targetType: input.type,
            targetId: input.id,
            reportedUserId: reported.userId,
            reporterId,
            reason: input.reason,
            notes: input.notes || null,
            snapshot: reported.snapshot as unknown as Prisma.InputJsonValue,
          },
        })
      } catch (error: unknown) {
        if ((error as { code?: string })?.code === "P2002") {
          throw new TRPCError({ code: "CONFLICT", message: "You already reported this." })
        }
        throw error
      }
      return { success: true }
    }),
})
