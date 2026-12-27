"use client"
/**
 * The small rows above the message box in a commission chat (app/professional-dms/[id]):
 *  - Artist, before the buyer pays: change the price and the due date.
 *  - Buyer, once finished: say whether the artist may show the piece.
 *  - Artist, once finished: share it if the buyer agreed, and ask for an unfair rating to be reviewed.
 * Renders nothing when none of these apply.
 */
import { useState } from "react"
import { trpc } from "@/components/providers"
import { dollars } from "@/lib/money"

type CommissionForTools = {
  id: string
  status: string
  agreedPrice: number | null
  deadline: Date | string | null
  buyerRating: number | null
  ratingFlagged: boolean
  ratingReviewedAt: Date | string | null
  displayAsExample: boolean
  displayPermissionAnswered: boolean
  artistFeedShareOffered: boolean
  artist: { username: string | null }
}

/** Midday on the chosen day, so the date reads the same in every time zone nearby. */
export const dayToDeadline = (day: string) => new Date(`${day}T12:00:00`).toISOString()

/** A date as yyyy-mm-dd in the viewer's own time zone, for date fields. */
const toDay = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

/** The earliest due date that can be picked. */
export const tomorrow = () => toDay(new Date(Date.now() + 24 * 60 * 60 * 1000))

export default function CommissionTools({ commission, isArtist }: { commission: CommissionForTools; isArtist: boolean }) {
  const utils = trpc.useUtils()
  const { id, status } = commission
  const [editing, setEditing] = useState<"price" | "due" | null>(null)
  const [value, setValue] = useState("")
  const saved = { onSuccess: () => { setEditing(null); void utils.commission.getById.invalidate({ id }) } }
  const updatePrice = trpc.commission.updatePrice.useMutation(saved)
  const setDeadline = trpc.commission.setDeadline.useMutation(saved)
  const setPermission = trpc.commission.setDisplayPermission.useMutation(saved)
  const share = trpc.commission.shareToFeed.useMutation(saved)
  const flagRating = trpc.commission.flagRating.useMutation(saved)
  const actions = [updatePrice, setDeadline, setPermission, share, flagRating]
  const busy = actions.some((action) => action.isPending)
  const error = actions.find((action) => action.error)?.error

  const done = status === "COMPLETE"
  const canEditTerms = isArtist && status === "ACCEPTED"
  const canAnswer = !isArtist && done && !commission.displayPermissionAnswered
  const canShare = isArtist && done && commission.displayAsExample && !commission.artistFeedShareOffered
  const showRating = isArtist && done && commission.buyerRating !== null
  if (!canEditTerms && !canAnswer && !canShare && !showRating) return null

  function open(field: "price" | "due") {
    actions.forEach((action) => action.reset())
    setValue(field === "price" ? String(commission.agreedPrice ?? "") : commission.deadline ? toDay(new Date(commission.deadline)) : "")
    setEditing(field)
  }
  const price = Number(value)
  const valid = editing === "price" ? price > 0 && Math.round(price * 100) / 100 === price : value >= tomorrow()
  function save(event: React.FormEvent) {
    event.preventDefault()
    if (!valid || busy) return
    if (editing === "price") updatePrice.mutate({ id, price })
    else setDeadline.mutate({ id, deadline: dayToDeadline(value) })
  }

  const termRow = (field: "price" | "due", label: string, shown: string) => editing === field ? (
    <form className="commission-tool" onSubmit={save}>
      <label>
        {label}
        {field === "price"
          ? <input type="number" inputMode="decimal" min="0.01" step="0.01" autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
          : <input type="date" min={tomorrow()} autoFocus value={value} onChange={(e) => setValue(e.target.value)} />}
      </label>
      <button type="submit" disabled={!valid || busy}>Save</button>
      <button type="button" onClick={() => setEditing(null)}>Cancel</button>
    </form>
  ) : (
    <div className="commission-tool">
      <span>{label} <strong>{shown}</strong></span>
      <button onClick={() => open(field)}>Change</button>
    </div>
  )

  return (
    <div className="commission-tools">
      {canEditTerms && <>
        {termRow("price", "Price", commission.agreedPrice === null ? "not set" : dollars(commission.agreedPrice))}
        {termRow("due", "Due", commission.deadline ? new Date(commission.deadline).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "not set")}
      </>}
      {canAnswer && (
        <div className="commission-tool">
          <span>Can {commission.artist.username ? `@${commission.artist.username}` : "the artist"} show this piece as an example of their work?</span>
          <button disabled={busy} onClick={() => setPermission.mutate({ id, allow: true })}>Yes</button>
          <button disabled={busy} onClick={() => setPermission.mutate({ id, allow: false })}>No</button>
        </div>
      )}
      {canShare && (
        <div className="commission-tool">
          <span>The buyer said you can show this</span>
          <button disabled={busy} onClick={() => share.mutate({ id })}>{share.isPending ? "Sharing…" : "Share to feed"}</button>
        </div>
      )}
      {showRating && (
        <div className="commission-tool">
          <span>Rated <strong>{commission.buyerRating} out of 5</strong></span>
          {!commission.ratingFlagged && <button disabled={busy} onClick={() => flagRating.mutate({ id })}>Rating is unfair</button>}
          {commission.ratingFlagged && !commission.ratingReviewedAt && <span>A moderator will review it</span>}
        </div>
      )}
      {error && <p role="alert">{error.message}</p>}
    </div>
  )
}
