"use client"

import { useEffect, useRef } from "react"

/**
 * A pop-up that slides up from the bottom on phones and sits centered on bigger screens.
 * Closes on Escape or a tap outside. Styling: ".sheet" in app/globals.css.
 */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialogRef.current?.showModal() }, [])

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      // Escape closes only this pop-up, not the opened post underneath it.
      onKeyDown={(e) => { if (e.key === "Escape") e.stopPropagation() }}
      onClick={(e) => { if (e.target === dialogRef.current) onClose() }}
    >
      <div className="sheet-content">
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
