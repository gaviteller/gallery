import { beforeEach, describe, expect, it, vi } from "vitest"
import { createCallerFactory } from "@/lib/trpc"
import { appRouter } from "@/server/routers/_app"

const prisma = { user: { updateMany: vi.fn(), update: vi.fn() } }
const callerWho = (needsBirthday: boolean) =>
  createCallerFactory(appRouter)({
    prisma: prisma as never,
    session: { user: { id: "u1", needsBirthday }, expires: "2999-01-01" } as never,
  })

describe("a birthday is required", () => {
  beforeEach(() => vi.clearAllMocks())

  it("blocks changes until there is a birthday", async () => {
    await expect(callerWho(true).user.completeOnboarding({ sellingEnabled: false })).rejects.toThrow(/date of birth/)
    expect(prisma.user.update).not.toHaveBeenCalled()
  })

  it("allows changes once there is one", async () => {
    await callerWho(false).user.completeOnboarding({ sellingEnabled: false })
    expect(prisma.user.update).toHaveBeenCalledOnce()
  })

  it("saves a birthday only if the account has none yet", async () => {
    await callerWho(true).user.saveBirthday({ dateOfBirth: "1995-06-14" })
    expect(prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: "u1", dateOfBirth: null },
      data: { dateOfBirth: new Date("1995-06-14") },
    })
  })

  it("never saves the birthday of someone under 13", async () => {
    const dateOfBirth = `${new Date().getFullYear() - 10}-01-01`
    await expect(callerWho(true).user.saveBirthday({ dateOfBirth })).rejects.toThrow(/at least 13/)
    expect(prisma.user.updateMany).not.toHaveBeenCalled()
  })
})
