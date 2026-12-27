"use client"

import { useState } from "react"
import { trpc } from "@/components/providers"
import Sheet from "@/components/Sheet"
import type { ReportReason } from "@prisma/client"

/** The list people choose from, in this order. The admin panel has the same one in lib/tickets.ts. */
const REASON_LABELS: Record<ReportReason, string> = {
  SPAM: "Spam",
  HARASSMENT: "Harassment",
  HATE_SPEECH: "Hate Speech",
  NUDITY: "Nudity / Sexual Content",
  GORE: "Gore / Graphic Violence",
  CSAM: "Child Safety",
  COPYRIGHT: "Copyright Violation",
  UNLABELLED_AI: "Unlabelled AI-Generated Content",
  OTHER: "Something else is wrong with this",
}

/** Words for each thing that can be reported. */
const TARGET_NAMES = {
  POST: "post",
  COMMENT: "comment",
  DIRECT_MESSAGE: "message",
  COMMISSION_MESSAGE: "message",
  PROFILE: "profile",
  LISTING: "listing",
} as const

/** What is being reported. `preview` is shown in the pop-up, so people can see they picked the right thing. */
export type ReportTarget = { type: keyof typeof TARGET_NAMES; id: string; preview?: string }

interface ReportModalProps {
  target: ReportTarget
  onClose: () => void
  /** Called after the report is sent. Without it, the pop-up itself says thanks. */
  onReported?: () => void
}

export default function ReportModal({ target, onClose, onReported }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason | "">("")
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const name = TARGET_NAMES[target.type]

  const result = {
    onSuccess: () => {
      if (!onReported) return setSent(true)
      onReported()
      onClose()
    },
    onError: (err: { message: string; data?: { code?: string } | null }) => {
      const code = err.data?.code
      if (code === "CONFLICT") setError(`You have already reported this ${name}.`)
      else if (code === "FORBIDDEN" || code === "NOT_FOUND") setError(err.message)
      else setError("Something went wrong. Please try again.")
    },
  }
  const reportPost = trpc.post.report.useMutation(result)
  const reportOther = trpc.report.create.useMutation(result)
  const sending = reportPost.isPending || reportOther.isPending

  function send() {
    if (!reason) return
    if (target.type === "POST") reportPost.mutate({ postId: target.id, reason })
    else reportOther.mutate({ type: target.type, id: target.id, reason })
  }

  if (sent) {
    return (
      <Sheet title="Report sent" onClose={onClose}>
        <p role="status">Thanks. A moderator will look at it.</p>
        <button onClick={onClose}>Done</button>
      </Sheet>
    )
  }

  return (
    <Sheet title={`Report ${name}`} onClose={onClose}>
      {target.preview && <blockquote className="sheet-quote">{target.preview}</blockquote>}
      <label>
        Reason
        <select value={reason} onChange={(e) => setReason(e.target.value as ReportReason)}>
          <option value="" disabled>Choose a reason</option>
          {Object.entries(REASON_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>

      {error && <p role="alert" className="sheet-error">{error}</p>}

      <button className="sheet-primary" disabled={sending || !reason} onClick={send}>
        {sending ? "Sending…" : "Send report"}
      </button>
      <button onClick={onClose}>Cancel</button>
    </Sheet>
  )
}
