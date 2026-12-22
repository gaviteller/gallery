"use client"
/**
 * Sends errors that happen in the browser to /api/client-error, so they show up in
 * admin → Errors. Mounted once in components/providers.tsx. Renders nothing.
 * At most a few reports per page load, so a looping error can't flood the server.
 */
import { useEffect } from "react"

const MAX_REPORTS_PER_PAGE_LOAD = 5

export default function ErrorReporter() {
  useEffect(() => {
    let sent = 0
    const report = (message: string, stack?: string) => {
      if (sent >= MAX_REPORTS_PER_PAGE_LOAD || !message) return
      sent++
      const body = JSON.stringify({ message: message.slice(0, 500), stack: stack?.slice(0, 4000), path: location.pathname })
      // keepalive lets the report finish even if the page is closing
      fetch("/api/client-error", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {})
    }
    const onError = (event: ErrorEvent) => {
      // "Script error." comes from other sites' scripts and carries no details
      if (event.message === "Script error.") return
      report(event.message, event.error?.stack)
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason
      report(reason instanceof Error ? reason.message : String(reason), reason instanceof Error ? reason.stack : undefined)
    }
    window.addEventListener("error", onError)
    window.addEventListener("unhandledrejection", onRejection)
    return () => {
      window.removeEventListener("error", onError)
      window.removeEventListener("unhandledrejection", onRejection)
    }
  }, [])
  return null
}
