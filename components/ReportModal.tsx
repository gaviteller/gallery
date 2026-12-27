"use client"

import { useState } from "react"
import { trpc } from "@/components/providers"
import Sheet from "@/components/Sheet"
import type { ReportReason } from "@prisma/client"

const REASON_LABELS: Record<ReportReason, string> = {
  SPAM: "Spam",
  HARASSMENT: "Harassment",
  HATE_SPEECH: "Hate Speech",
  GORE: "Gore / Graphic Violence",
  CSAM: "Child Safety",
  COPYRIGHT: "Copyright Violation",
  UNLABELLED_AI: "Unlabelled AI-Generated Content",
  OTHER: "Other",
}

interface ReportModalProps {
  postId: string
  onClose: () => void
  onReported: () => void
}

export default function ReportModal({ postId, onClose, onReported }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>("SPAM")
  const [notes, setNotes] = useState("")
  const [error, setError] = useState<string | null>(null)

  const report = trpc.post.report.useMutation({
    onSuccess: () => {
      onReported()
      onClose()
    },
    onError: (err) => {
      if (err.data?.code === "CONFLICT") {
        setError("You have already reported this post.")
      } else {
        setError("Something went wrong. Please try again.")
      }
    },
  })

  return (
    <Sheet title="Report post" onClose={onClose}>
      <div className="sheet-options" role="radiogroup" aria-label="Reason">
        {Object.entries(REASON_LABELS).map(([value, label]) => (
          <button key={value} role="radio" aria-checked={reason === value} onClick={() => setReason(value as ReportReason)}>
            {label}
          </button>
        ))}
      </div>

      <label>
        Notes (optional)
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Describe the issue…"
        />
      </label>

      {error && <p role="alert" className="sheet-error">{error}</p>}

      <button
        className="sheet-primary"
        disabled={report.isPending}
        onClick={() => report.mutate({ postId, reason, notes: notes || undefined })}
      >
        {report.isPending ? "Sending…" : "Send report"}
      </button>
      <button onClick={onClose}>Cancel</button>
    </Sheet>
  )
}
