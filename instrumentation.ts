/**
 * Next.js calls onRequestError for errors thrown while rendering a page, running a
 * server action or an API route. We save them for admin → Errors (lib/error-log.ts).
 * See node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation.md
 */
import type { Instrumentation } from "next"

export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return // the database client only runs on Node
  const { logError } = await import("@/lib/error-log")
  const err = error as Error & { digest?: string }
  await logError({
    source: "server",
    message: err.message || `Server error ${err.digest ?? ""}`.trim(),
    stack: err.stack,
    path: request.path,
  })
}
