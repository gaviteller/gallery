"use client"

import { useEffect, useRef } from "react"
import { createPortal } from "react-dom"

/**
 * A pop-up that slides up from the bottom on phones and sits centered on bigger screens.
 * Closes on Escape or a tap outside. Drawn directly in <body> so page styles can't change its look. Styling: ".sheet" in app/globals.css.
 */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialogRef.current?.showModal() }, [])

  return createPortal(
    <dialog
      ref={dialogRef}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      // Keep taps and Escape in here, so they don't also close whatever is open underneath.
      onKeyDown={(e) => e.stopPropagation()}
      onClick={(e) => { e.stopPropagation(); if (e.target === dialogRef.current) onClose() }}
    >
      <div className="sheet-content">
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>,
    document.body,
  )
}
