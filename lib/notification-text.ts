/** What a notification says and where it leads — shared by the bell panel and the /notifications inbox. */
export type NotificationLike = { type: string; message: string | null; fromUser: { username: string | null } | null }

export function notificationText(n: NotificationLike): string {
  if (n.message) return n.message
  const type = n.type.split(":")[0]
  const labels: Record<string, string> = {
    follow: "started following you",
    like: "liked your post",
    comment: "commented on your post",
    dm: "sent you a message",
    commission_request: "sent you a commission request",
    commission_message: "sent you a message",
    commission_accepted: "accepted your commission request",
    commission_declined: "declined your commission request",
    commission_cancelled: "cancelled their commission",
    commission_paid: "confirmed payment for their commission",
    commission_delivered: "delivered your commission",
    commission_complete: "confirmed commission receipt",
    commission_disputed: "opened a dispute on your commission",
    commission_deadline_set: "set a deadline for your commission",
    commission_deadline_updated: "updated the commission deadline",
    commission_price_changed: "changed the price of your commission",
    commission_dispute_decided: "A moderator decided a dispute on your commission.",
    commission_rating_reviewed: "A moderator reviewed a rating.",
    commission_deadline_approaching: "A commission deadline is coming up.",
    ban: "Your account has been suspended.",
    lift_ban: "Your account suspension has been lifted.",
    post_deleted: "A post was removed from your account.",
    post_removed_tos: "A post was removed for violating our Terms of Service.",
    post_removed_dmca: "A post was removed following a DMCA claim.",
    post_removed_moderator: "A post was removed after a moderation review.",
    strike_reversed: "A strike on your account was reversed.",
    post_pending_review: "One of your posts is under review.",
    appeal_approved: "Your appeal has been approved.",
    appeal_denied: "Your appeal has been denied.",
    site_notice: "A message from the Gallery team.",
    post_auto_removed: "A post was removed from your account.",
    commission_auto_released: "Payment for a commission was released automatically.",
    commission_auto_cancelled: "A commission was cancelled automatically.",
  }
  return labels[type ?? ""] ?? n.type
}

/** Removals the person can appeal. */
const REMOVED_POST = ["post_removed_tos", "post_removed_moderator", "post_auto_removed"]

/** About a commission, but sent by Gallery and not by the other person. */
const COMMISSION_NOTICES = ["commission_deadline_approaching", "commission_dispute_decided", "commission_rating_reviewed"]

/** True when the notification is from another member. Everything else is from Gallery itself. */
export function isFromMember(type: string): boolean {
  const prefix = type.split(":")[0]
  return ["follow", "like", "comment", "dm"].includes(prefix) || (prefix.startsWith("commission_") && !COMMISSION_NOTICES.includes(prefix))
}

/** Where tapping a notification goes. Likes and comments open the viewer's own post, so they need the viewer's username. */
export function notificationLink(n: NotificationLike, viewerUsername?: string | null): string | null {
  const [prefix, id] = n.type.split(":")
  if (REMOVED_POST.includes(prefix)) return "/appeal"
  if (COMMISSION_NOTICES.includes(prefix) && id) return `/professional-dms/${id}`
  if (!n.fromUser) return null
  if (prefix === "follow") return `/@${n.fromUser.username}`
  if (prefix === "like" || prefix === "comment") return viewerUsername && id ? `/@${viewerUsername}/${id}` : null
  if (prefix === "dm") return `/messages/${id}`
  if (id) return `/professional-dms/${id}`
  return null
}
