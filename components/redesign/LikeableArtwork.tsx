"use client"
/**
 * A post's picture. Double tap likes it (a heart pops up); a single tap runs `onTap` if given.
 * The picture's shape is remembered once it has loaded, so coming Back to a page
 * doesn't make everything jump while the pictures load again.
 */
import { useEffect, useRef, useState } from "react"
import { Heart } from "lucide-react"
import ProtectedArtwork from "@/components/ProtectedArtwork"

const DOUBLE_TAP_MS = 250
const knownShapes = new Map<string, number>() // picture address → width ÷ height

export default function LikeableArtwork({ src, alt, className = "", onTap, onDoubleTap }: { src: string; alt: string; className?: string; onTap?: () => void; onDoubleTap: () => void }) {
  const [shape, setShape] = useState(() => knownShapes.get(src))
  const [burst, setBurst] = useState(0)
  const boxRef = useRef<HTMLDivElement>(null)
  const waiting = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const img = boxRef.current?.querySelector("img")
    if (!img) return
    const remember = () => {
      if (!img.naturalWidth) return
      const ratio = img.naturalWidth / img.naturalHeight
      knownShapes.set(src, ratio)
      setShape(ratio)
    }
    if (img.complete) remember()
    img.addEventListener("load", remember)
    return () => img.removeEventListener("load", remember)
  }, [src])

  useEffect(() => () => { if (waiting.current) clearTimeout(waiting.current) }, [])

  function handleClick(event: React.MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return // opening in a new tab
    if (waiting.current) {
      clearTimeout(waiting.current)
      waiting.current = null
      setBurst((n) => n + 1)
      onDoubleTap()
      return
    }
    // Wait a moment to see whether a second tap follows.
    waiting.current = setTimeout(() => { waiting.current = null; onTap?.() }, DOUBLE_TAP_MS)
  }

  return (
    <div ref={boxRef} className={`gx-art ${shape ? "is-loaded" : ""} ${className}`} style={{ "--shape": shape ?? 0.8 } as React.CSSProperties} onClick={handleClick}>
      <ProtectedArtwork src={src} alt={alt} />
      {burst > 0 && <Heart key={burst} className="gx-heart-burst" size={96} fill="currentColor" aria-hidden="true" />}
    </div>
  )
}
