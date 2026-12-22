import { fetchRequestHandler } from "@trpc/server/adapters/fetch"
import { appRouter } from "@/server/routers/_app"
import { createContext } from "@/server/context"
import { logError } from "@/lib/error-log"

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: "/api/trpc",
    req,
    router: appRouter,
    createContext,
    // Expected errors (not signed in, not found, bad input…) are part of normal use.
    // Only genuine crashes are saved for admin → Errors.
    onError: ({ error, path, ctx }) => {
      if (error.code !== "INTERNAL_SERVER_ERROR") return
      void logError({
        source: "server",
        message: error.message,
        stack: error.cause?.stack ?? error.stack,
        path: `trpc/${path ?? "unknown"}`,
        userId: ctx?.session?.user?.id ?? null,
      })
    },
  })

export { handler as GET, handler as POST }
