/** A post reported for child safety is evidence: its owner's Delete must hide it, not erase it. */
import { describe, it, expect, vi, beforeEach } from "vitest"
import { createCallerFactory } from "@/lib/trpc"
import { appRouter } from "@/server/routers/_app"

const db = {
  user: { findUnique: vi.fn() },
  post: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  report: { count: vi.fn() },
}
const owner = createCallerFactory(appRouter)({ session: { user: { id: "owner" } } as never, prisma: db as never })

beforeEach(() => {
  vi.clearAllMocks()
  db.user.findUnique.mockResolvedValue({ bannedUntil: null })
  db.post.findUnique.mockResolvedValue({ userId: "owner" })
})

describe("post.delete", () => {
  it("keeps the post, hidden, when it has a child safety report", async () => {
    db.report.count.mockResolvedValue(1)
    await owner.post.delete({ id: "p1" })
    expect(db.post.delete).not.toHaveBeenCalled()
    expect(db.post.update.mock.calls[0][0].data).toMatchObject({ status: "REMOVED", removedAt: null })
    // Reports a moderator already looked at and dismissed don't count.
    expect(db.report.count.mock.calls[0][0].where).toEqual({ postId: "p1", reason: "CSAM", status: { not: "REVIEWED_KEPT" } })
  })

  it("really deletes any other post", async () => {
    db.report.count.mockResolvedValue(0)
    await owner.post.delete({ id: "p1" })
    expect(db.post.delete).toHaveBeenCalledWith({ where: { id: "p1" } })
  })
})
