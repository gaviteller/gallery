/** Deleting an account, changing email, reporting things other than posts, and changing a commission's price. */
import { describe, it, expect, vi, beforeEach } from "vitest"
import bcrypt from "bcryptjs"
import { createCallerFactory } from "@/lib/trpc"
import { appRouter } from "@/server/routers/_app"
import { eraseAccount } from "@/server/lib/account-deletion"

const PASSWORD = "correct horse"
const account = { password: bcrypt.hashSync(PASSWORD, 4), email: "old@example.com", isAdmin: false, isModerator: false, bannedUntil: null, deletionRequestedAt: null }

const db = {
  user: { findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn(), findMany: vi.fn() },
  commission: { count: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
  pushSubscription: { deleteMany: vi.fn() },
  directMessage: { findUnique: vi.fn(), findMany: vi.fn() },
  contentReport: { create: vi.fn(), count: vi.fn() },
  report: { count: vi.fn() },
  strike: { count: vi.fn() },
  professionalMessage: { create: vi.fn() },
  notification: { create: vi.fn() },
  $transaction: vi.fn(),
}
const me = createCallerFactory(appRouter)({ session: { user: { id: "me" } } as never, prisma: db as never })

beforeEach(() => {
  vi.resetAllMocks()
  db.user.findUnique.mockResolvedValue(account)
  db.commission.count.mockResolvedValue(0)
})

describe("user.deleteAccount", () => {
  it("hides the account when the password is right", async () => {
    await me.user.deleteAccount({ password: PASSWORD })
    expect(db.user.update.mock.calls[0][0]).toMatchObject({ where: { id: "me" }, data: { deletionRequestedAt: expect.any(Date) } })
  })

  it("refuses a wrong password, an open commission, and team accounts", async () => {
    await expect(me.user.deleteAccount({ password: "wrong" })).rejects.toThrow("incorrect")
    db.commission.count.mockResolvedValue(2)
    await expect(me.user.deleteAccount({ password: PASSWORD })).rejects.toThrow("2 open commissions")
    db.commission.count.mockResolvedValue(0)
    db.user.findUnique.mockResolvedValue({ ...account, isAdmin: true })
    await expect(me.user.deleteAccount({ password: PASSWORD })).rejects.toThrow("Team accounts")
    expect(db.user.update).not.toHaveBeenCalled()
  })
})

describe("eraseAccount", () => {
  it("never touches an account with child safety evidence", async () => {
    db.report.count.mockResolvedValue(1)
    db.contentReport.count.mockResolvedValue(0)
    db.strike.count.mockResolvedValue(0)
    expect(await eraseAccount(db as never, "me")).toBe("kept")
    expect(db.$transaction).not.toHaveBeenCalled()
  })

  it("skips someone who signed in again", async () => {
    for (const table of [db.report, db.contentReport, db.strike]) table.count.mockResolvedValue(0)
    expect(await eraseAccount(db as never, "me")).toBe("skipped")
    expect(db.$transaction).not.toHaveBeenCalled()
  })
})

describe("user.changeEmail", () => {
  it("refuses an email another account uses, and a wrong password", async () => {
    db.user.findFirst.mockResolvedValue({ id: "other" })
    await expect(me.user.changeEmail({ email: "Taken@Example.com", password: PASSWORD })).rejects.toThrow("Another account")
    await expect(me.user.changeEmail({ email: "new@example.com", password: "wrong" })).rejects.toThrow("incorrect")
    expect(db.user.update).not.toHaveBeenCalled()
  })
})

describe("report.create", () => {
  const message = (senderId: string, participantB = "me") => ({
    id: "m1", text: "bad", createdAt: new Date(), sender: { username: "them" }, senderId, hidden: false,
    conversationId: "c1", conversation: { participantA: "them", participantB },
  })
  const report = () => me.report.create({ type: "DIRECT_MESSAGE", id: "m1", reason: "HARASSMENT" })

  it("saves the message with the ones around it", async () => {
    db.directMessage.findUnique.mockResolvedValue(message("them"))
    db.directMessage.findMany.mockResolvedValue([])
    await report()
    expect(db.contentReport.create.mock.calls[0][0].data).toMatchObject({ reportedUserId: "them", reporterId: "me", snapshot: { text: "bad", nearby: [{ from: "them", reported: true }] } })
  })

  it("refuses people outside the chat, and your own messages", async () => {
    db.directMessage.findUnique.mockResolvedValue(message("them", "someone"))
    await expect(report()).rejects.toThrow("no longer here")
    db.directMessage.findUnique.mockResolvedValue(message("me"))
    db.directMessage.findMany.mockResolvedValue([])
    await expect(report()).rejects.toThrow("yourself")
    expect(db.contentReport.create).not.toHaveBeenCalled()
  })
})

describe("commission.updatePrice", () => {
  it("tells the buyer, and refuses once they have paid", async () => {
    db.commission.findUnique.mockResolvedValue({ artistId: "me", buyerId: "buyer", status: "ACCEPTED", agreedPrice: 50 })
    db.commission.updateMany.mockResolvedValue({ count: 1 })
    await me.commission.updatePrice({ id: "c1", price: 65.5 })
    expect(db.professionalMessage.create.mock.calls[0][0].data.text).toBe("Price changed from $50 to $65.50.")
    expect(db.notification.create.mock.calls[0][0].data).toMatchObject({ userId: "buyer", type: "commission_price_changed:c1" })
    db.commission.updateMany.mockResolvedValue({ count: 0 })
    await expect(me.commission.updatePrice({ id: "c1", price: 70 })).rejects.toThrow("already paid")
  })
})
