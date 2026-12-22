/**
 * Receives errors that happened in someone's browser (sent by components/ErrorReporter.tsx)
 * and saves them for admin → Errors. Accepts small JSON bodies only.
 */
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { logError } from "@/lib/error-log"

const MAX_BODY_BYTES = 8_000

export async function POST(req: Request) {
  const text = await req.text()
  if (text.length > MAX_BODY_BYTES) return new Response(null, { status: 413 })
  let body: { message?: unknown; stack?: unknown; path?: unknown }
  try { body = JSON.parse(text) } catch { return new Response(null, { status: 400 }) }
  if (typeof body.message !== "string" || !body.message) return new Response(null, { status: 400 })

  const session = await getServerSession(authOptions)
  await logError({
    source: "browser",
    message: body.message,
    stack: typeof body.stack === "string" ? body.stack : null,
    path: typeof body.path === "string" ? body.path : null,
    userId: session?.user?.id ?? null,
  })
  return new Response(null, { status: 204 })
}
