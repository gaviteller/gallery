/**
 * DELETING AN ACCOUNT
 *
 * 1. The person asks in Settings (user.deleteAccount): `deletionRequestedAt` is set and
 *    everything of theirs is hidden at once. Every public list filters with NOT_LEAVING.
 * 2. Signing in again within 30 days clears it and everything is back (lib/auth.ts).
 * 3. After 30 days the nightly job (/api/cron/erase-accounts) calls eraseAccount.
 *
 * What survives the erase, because it has to:
 *  - Child safety evidence: the whole account stays, hidden, until the team dismisses the report.
 *  - Sales, finished commissions and strikes: they belong to the other person or to Gallery's
 *    records, so an empty "Deleted account" with no name, email, or pictures stays behind for them.
 */
import type { PrismaClient } from "@prisma/client"
import { imageHash } from "@/lib/image-links"

export const DELETION_GRACE_DAYS = 30

/** Prisma filter: people who haven't deleted their account. */
export const NOT_LEAVING = { deletionRequestedAt: null } as const

/** Commissions in these states still need something from both people. */
export const OPEN_COMMISSION_STATUSES = ["PENDING", "ACCEPTED", "IN_PROGRESS", "DELIVERED", "DISPUTED"] as const

/** True when something on this account was reported for child safety and the team hasn't dismissed it. */
export async function hasChildSafetyEvidence(prisma: PrismaClient, userId: string): Promise<boolean> {
  const open = { reason: "CSAM" as const, status: { not: "REVIEWED_KEPT" as const } }
  const [posts, other, strikes] = await Promise.all([
    prisma.report.count({ where: { ...open, post: { userId } } }),
    prisma.contentReport.count({ where: { ...open, reportedUserId: userId } }),
    prisma.strike.count({ where: { userId, violation: "NCMEC_VIOLATION", reversed: false } }),
  ])
  return posts + other + strikes > 0
}

/** Deletes the saved copies (/api/img links) of these pictures, unless someone else uses the same picture. */
async function deletePictureCopies(prisma: PrismaClient, pictures: (string | null)[]) {
  for (const picture of new Set(pictures)) {
    if (!picture?.startsWith("data:image/")) continue
    const usedElsewhere = await Promise.all([
      prisma.post.count({ where: { image: picture } }),
      prisma.shopItem.count({ where: { image: picture } }),
      prisma.story.count({ where: { image: picture } }),
      prisma.user.count({ where: { OR: [{ image: picture }, { bannerImage: picture }, { commissionCardImages: { has: picture } }] } }),
    ])
    if (usedElsewhere.every((count) => count === 0)) {
      await prisma.imageBlob.deleteMany({ where: { hash: imageHash(picture) } })
    }
  }
}

/** Erases one account for good. Returns what happened, for the nightly job's summary. */
export async function eraseAccount(prisma: PrismaClient, userId: string): Promise<"erased" | "emptied" | "kept" | "skipped"> {
  if (await hasChildSafetyEvidence(prisma, userId)) return "kept"

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { deletionRequestedAt: true, image: true, bannerImage: true, commissionCardImages: true, bannedUntil: true, normalizedEmail: true },
  })
  if (!user?.deletionRequestedAt) return "skipped" // signed in again just now
  const openCommission = await prisma.commission.count({
    where: { OR: [{ buyerId: userId }, { artistId: userId }], status: { in: [...OPEN_COMMISSION_STATUSES] } },
  })
  if (openCommission > 0) return "skipped"

  const [posts, stories, listings, orders, cartOrders, commissions, strikes] = await Promise.all([
    prisma.post.findMany({ where: { userId }, select: { image: true } }),
    prisma.story.findMany({ where: { userId }, select: { image: true } }),
    prisma.shopItem.findMany({ where: { userId }, select: { image: true, _count: { select: { orders: true } } } }),
    prisma.shopOrder.count({ where: { OR: [{ buyerId: userId }, { sellerId: userId }] } }),
    prisma.cartOrder.count({ where: { buyerId: userId } }),
    prisma.commission.count({ where: { OR: [{ buyerId: userId }, { artistId: userId }], status: "COMPLETE" } }),
    prisma.strike.count({ where: { OR: [{ userId }, { issuedById: userId }] } }),
  ])
  const banned = !!user.bannedUntil && user.bannedUntil > new Date()
  const keepEmptyAccount = orders + cartOrders + commissions + strikes > 0 || banned
  const pictures = [
    ...posts.map((post) => post.image),
    ...stories.map((story) => story.image),
    ...listings.filter((listing) => listing._count.orders === 0).map((listing) => listing.image), // sold ones stay for their buyers
    user.image, user.bannerImage, ...user.commissionCardImages,
  ]

  const done = await prisma.$transaction(async (tx) => {
    // Claim it first: if they signed in again a moment ago, nothing below may happen.
    const claimed = await tx.user.updateMany({ where: { id: userId, deletionRequestedAt: { not: null } }, data: { password: null } })
    if (claimed.count === 0) return false

    // Links from other people's records to this person.
    await tx.report.updateMany({ where: { reporterId: userId }, data: { reporterId: null } })
    await tx.contentReport.updateMany({ where: { reporterId: userId }, data: { reporterId: null } })
    await tx.notification.deleteMany({ where: { OR: [{ userId }, { fromUserId: userId }] } })
    await tx.errorLog.updateMany({ where: { userId }, data: { userId: null } })
    // Moderation tickets stay for the team's reasons, without anything this person wrote.
    await tx.moderationTicket.updateMany({ where: { ownerId: userId }, data: { ownerId: null, contentText: null, appealText: null } })

    if (!keepEmptyAccount) {
      await tx.user.delete({ where: { id: userId } }) // everything else of theirs goes with it
      return true
    }

    await tx.post.deleteMany({ where: { userId } })
    await tx.story.deleteMany({ where: { userId } })
    await tx.storyView.deleteMany({ where: { viewerId: userId } })
    await tx.comment.deleteMany({ where: { userId } })
    await tx.like.deleteMany({ where: { userId } })
    await tx.commentLike.deleteMany({ where: { userId } })
    await tx.follow.deleteMany({ where: { OR: [{ followerId: userId }, { followingId: userId }] } })
    await tx.block.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } })
    await tx.conversation.deleteMany({ where: { OR: [{ participantA: userId }, { participantB: userId }] } })
    await tx.commissionFavorite.deleteMany({ where: { OR: [{ userId }, { artistId: userId }] } })
    await tx.commissionDropdownCategory.deleteMany({ where: { userId } })
    await tx.commission.deleteMany({ where: { OR: [{ buyerId: userId }, { artistId: userId }], status: { in: ["DECLINED", "CANCELLED"] } } })
    await tx.pushSubscription.deleteMany({ where: { userId } })
    await tx.session.deleteMany({ where: { userId } })
    await tx.account.deleteMany({ where: { userId } })
    await tx.shopItem.deleteMany({ where: { userId, orders: { none: {} } } })
    await tx.shopItem.updateMany({ where: { userId }, data: { status: "REMOVED" } })
    await tx.user.update({
      where: { id: userId },
      data: {
        name: "Deleted account", username: null, email: null, emailVerified: null, password: null,
        // Only a banned person's email is remembered, so deleting an account can't be used to dodge the ban.
        normalizedEmail: banned ? user.normalizedEmail : null,
        image: null, bannerImage: null, bio: null, websiteUrl: null, twitterHandle: null, instagramHandle: null, artstationHandle: null,
        commissionDescription: null, commissionTurnaround: null, commissionCardImages: [], artStyles: [], accountNotes: null, dateOfBirth: null,
        sellingEnabled: false, commissionStatus: "CLOSED", showRealName: false,
      },
    })
    return true
  }, { timeout: 30_000 })
  if (!done) return "skipped"

  await deletePictureCopies(prisma, pictures)
  return keepEmptyAccount ? "emptied" : "erased"
}
