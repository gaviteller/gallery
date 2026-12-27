"use client"
/**
 * Each style's own touches, drawn on top of its colours (unless the person switched
 * decorations off in Settings → Appearance).
 *
 *                     Christmas       Winter       Halloween           Spring
 *  <HeaderTrim/>      string lights   icicles      pumpkins and bats   flowers on a vine
 *  <FallingPieces/>   snow            snow         autumn leaves       petals
 *  <LikeBurst/>       flakes          flakes       sparks              petals
 *  hat on the logo    Santa hat       beanie       witch hat           flower crown   (SeasonalHat.tsx)
 *  Create button      gift ribbon     snow cap     cobweb              flower         (seasonal.css)
 *
 * Everything here is decorative: hidden from screen readers, never clickable, and still
 * for people whose device asks for reduced motion. Colours and movement: seasonal.css.
 */
import "@/app/redesign/seasonal.css"
import type { Decorations } from "./galleryThemes"
import { Bat, Flower, Icicle, Leaf, Pumpkin } from "./SeasonalShapes"

const BULB_COLOURS = ["#ff3b4e", "#f5c542", "#2fbf6b", "#ffffff", "#ff3b4e", "#2fbf6b", "#f5c542"]
const PETAL_COLOURS = ["#fb75bc", "#ffd3ea", "#c9a6ff"]
const ICICLE_LENGTHS = [15, 9, 21, 12, 7, 18, 10]

/** What hangs at each spot along the header, for each style. */
const TRIM_PIECES: Record<Decorations, (spot: number) => React.ReactNode> = {
  christmas: (spot) => <span className="gx-bulb" style={{ "--bulb": BULB_COLOURS[spot % BULB_COLOURS.length] } as React.CSSProperties} />,
  winter: (spot) => [0, 1, 2].map((i) => <Icicle key={i} length={ICICLE_LENGTHS[(spot * 3 + i) % ICICLE_LENGTHS.length]} />),
  halloween: (spot) => (spot % 4 === 0 ? <Pumpkin /> : spot % 4 === 2 ? <Bat /> : null),
  spring: (spot) => (spot % 2 ? <Leaf /> : <Flower petals={PETAL_COLOURS[(spot / 2) % PETAL_COLOURS.length]} />),
}
const TRIM_SPOTS = 28

/** Hangs along the bottom edge of the header. */
export function HeaderTrim({ decorations }: { decorations: Decorations }) {
  return (
    <div className="gx-trim" aria-hidden="true">
      {Array.from({ length: TRIM_SPOTS }, (_, spot) => (
        <span key={spot} className="gx-trim-spot" style={{ "--delay": `${(spot * 0.37) % 2.4}s` } as React.CSSProperties}>
          {TRIM_PIECES[decorations](spot)}
        </span>
      ))}
    </div>
  )
}

/** Fixed, hand-placed pieces (no randomness, so every render is identical). */
const PIECES = [
  { x: 12, size: 3, speed: 19, delay: 0, sway: 14 },
  { x: 38, size: 2, speed: 24, delay: -6, sway: 10 },
  { x: 64, size: 4, speed: 17, delay: -11, sway: 18 },
  { x: 22, size: 2, speed: 27, delay: -3, sway: 8 },
  { x: 80, size: 3, speed: 21, delay: -15, sway: 12 },
  { x: 50, size: 2, speed: 30, delay: -20, sway: 9 },
  { x: 6, size: 3, speed: 23, delay: -9, sway: 16 },
  { x: 72, size: 2, speed: 26, delay: -17, sway: 11 },
]

/** Slow snow, leaves or petals in the left and right page margins only, never over artwork. */
export function FallingPieces() {
  return (["left", "right"] as const).map((side) => (
    <div key={side} className={`gx-falling gx-falling-${side}`} aria-hidden="true">
      {PIECES.map((piece, i) => (
        <span
          key={i}
          className="gx-piece"
          style={{
            "--x": `${side === "left" ? piece.x : 100 - piece.x}%`,
            "--size": `${piece.size}px`,
            "--speed": `${piece.speed}s`,
            "--delay": `${piece.delay}s`,
            "--sway": `${piece.sway}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  ))
}

/** Six little pieces that fly out of a heart and fade. Remount (change `key`) to replay. */
export function LikeBurst() {
  return (
    <span className="gx-burst" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <i key={i} style={{ "--angle": `${i * 60 - 90}deg` } as React.CSSProperties} />
      ))}
    </span>
  )
}
