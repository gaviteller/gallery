import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"
import { createCallerFactory } from "@/lib/trpc"
import { appRouter } from "@/server/routers/_app"

vi.mock("@/lib/sendPush", () => ({ sendPushToUser: vi.fn().mockResolvedValue(undefined) }))
vi.mock("@/lib/ai-scan", () => ({ scanComment: vi.fn().mockResolvedValue(undefined) }))
import { sendPushToUser } from "@/lib/sendPush"

const createCaller = createCallerFactory(appRouter)

const db = {
  user: { findUnique: vi.fn(), findFirst: vi.fn() },
  post: { findUnique: vi.fn() },
  like: { deleteMany: vi.fn(), create: vi.fn() },
  commentLike: { deleteMany: vi.fn(), create: vi.fn() },
  comment: { create: vi.fn(), deleteMany: vi.fn(), findUnique: vi.fn() },
  block: { deleteMany: vi.fn(), create: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn() },
  follow: { deleteMany: vi.fn(), upsert: vi.fn() },
  conversation: { findUnique: vi.fn(), update: vi.fn() },
  directMessage: { create: vi.fn() },
  notification: { deleteMany: vi.fn(), create: vi.fn() },
  $transaction: vi.fn(async (ops: unknown[]) => ops),
}
const asViewer = (id = "me") => createCaller({ session: { user: { id } } as never, prisma: db as never })

beforeEach(() => {
  vi.clearAllMocks()
  db.user.findUnique.mockImplementation(async ({ select }: { select: Record<string, boolean> }) =>
    select.bannedUntil ? { bannedUntil: null } : { username: "liker", name: "Liker" })
})

describe("interaction.toggleLike", () => {
  it("unlikes when a like existed", async () => {
    db.like.deleteMany.mockResolvedValue({ count: 1 })
    expect(await asViewer().interaction.toggleLike({ postId: "p1" })).toEqual({ liked: false })
    expect(db.like.create).not.toHaveBeenCalled()
    expect(db.notification.deleteMany).toHaveBeenCalledWith({ where: { fromUserId: "me", type: "like:p1" } })
  })

  it("likes and notifies the post owner when no like existed", async () => {
    db.like.deleteMany.mockResolvedValue({ count: 0 })
    db.post.findUnique.mockResolvedValue({ userId: "owner", user: { username: "ownername" } })
    expect(await asViewer().interaction.toggleLike({ postId: "p1" })).toEqual({ liked: true })
    expect(db.like.create).toHaveBeenCalledWith({ data: { userId: "me", postId: "p1" } })
    expect(db.notification.create).toHaveBeenCalledWith({ data: { userId: "owner", fromUserId: "me", type: "like:p1", message: null } })
    expect(sendPushToUser).toHaveBeenCalledWith(db, "owner", expect.objectContaining({ body: "Liker liked your post", url: "/@ownername/p1" }))
  })

  it("does not notify when liking your own post", async () => {
    db.like.deleteMany.mockResolvedValue({ count: 0 })
    db.post.findUnique.mockResolvedValue({ userId: "me", user: { username: "me" } })
    await asViewer().interaction.toggleLike({ postId: "p1" })
    expect(sendPushToUser).not.toHaveBeenCalled()
    expect(db.notification.create).not.toHaveBeenCalled()
  })
})

describe("interaction.deleteComment", () => {
  it("only deletes the viewer's own comment", async () => {
    await asViewer().interaction.deleteComment({ id: "c1" })
    expect(db.comment.deleteMany).toHaveBeenCalledWith({ where: { id: "c1", userId: "me" } })
  })
})

describe("block.toggle", () => {
  it("unblocks when already blocked", async () => {
    db.user.findFirst.mockResolvedValue({ id: "them" })
    db.block.deleteMany.mockResolvedValue({ count: 1 })
    expect(await asViewer().block.toggle({ username: "them" })).toEqual({ blocked: false })
    expect(db.block.create).not.toHaveBeenCalled()
  })

  it("blocks and removes follows both ways when not blocked", async () => {
    db.user.findFirst.mockResolvedValue({ id: "them" })
    db.block.deleteMany.mockResolvedValue({ count: 0 })
    expect(await asViewer().block.toggle({ username: "them" })).toEqual({ blocked: true })
    expect(db.block.create).toHaveBeenCalledWith({ data: { blockerId: "me", blockedId: "them" } })
    expect(db.follow.deleteMany).toHaveBeenCalled()
  })

  it("refuses to block yourself", async () => {
    db.user.findFirst.mockResolvedValue({ id: "me" })
    await expect(asViewer().block.toggle({ username: "me" })).rejects.toThrow("You cannot block yourself.")
  })
})

describe("people who blocked each other", () => {
  beforeEach(() => {
    db.block.findFirst.mockResolvedValue({ id: "b1" })
    db.like.deleteMany.mockResolvedValue({ count: 0 })
    db.commentLike.deleteMany.mockResolvedValue({ count: 0 })
    db.post.findUnique.mockResolvedValue({ userId: "them", user: { username: "them" } })
    db.comment.findUnique.mockResolvedValue({ userId: "them" })
  })
  afterEach(() => { db.block.findFirst.mockResolvedValue(null) })

  it("can't like, comment, or like each other's comments", async () => {
    await expect(asViewer().interaction.toggleLike({ postId: "p1" })).rejects.toThrow("can’t like this post")
    await expect(asViewer().interaction.addComment({ postId: "p1", text: "hi" })).rejects.toThrow("can’t comment")
    await expect(asViewer().interaction.toggleCommentLike({ commentId: "c1" })).rejects.toThrow("can’t like this comment")
    expect(db.like.create).not.toHaveBeenCalled()
    expect(db.comment.create).not.toHaveBeenCalled()
    expect(db.commentLike.create).not.toHaveBeenCalled()
  })

  it("can still take back a like left before the block", async () => {
    db.like.deleteMany.mockResolvedValue({ count: 1 })
    expect(await asViewer().interaction.toggleLike({ postId: "p1" })).toEqual({ liked: false })
  })

  it("can't follow each other", async () => {
    db.user.findUnique.mockResolvedValue({ id: "them" })
    await expect(asViewer().follow.follow({ username: "them" })).rejects.toThrow("can’t follow")
    expect(db.follow.upsert).not.toHaveBeenCalled()
  })

  it("can't send messages in a conversation they already had", async () => {
    db.conversation.findUnique.mockResolvedValue({ participantA: "me", participantB: "them", lastReadAtA: null, lastReadAtB: null })
    await expect(asViewer().dm.send({ conversationId: "conv", text: "hi" })).rejects.toThrow("can’t message")
    expect(db.directMessage.create).not.toHaveBeenCalled()
  })
})
