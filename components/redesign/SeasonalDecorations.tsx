"use client"
/**
 * Extra holiday touches drawn on top of a theme (only when the theme has `decorations`
 * and the person hasn't switched decorations off in Settings → Appearance).
 *
 * Christmas:
 *  - <HolidayLights/>  a sagging wire of twinkling bulbs along the bottom of the header.
 *  - <Snowfall/>       slow snow in the left and right page margins only — never over artwork.
 *  - <SnowBurst/>      a few flakes that pop out of the heart when someone likes a post.
 * The Santa hat (GalleryLogo), candy-cane drips (GalleryPaintDrips) and the ribbon on
 * "Create post" (seasonal.css) live with the parts they decorate.
 *
 * Everything is decorative: hidden from screen readers, never clickable, and the
 * animation stops for people whose device asks for reduced motion (seasonal.css).
 */
import "@/app/redesign/seasonal.css"

const BULB_COLOURS = ["#ff3b4e", "#f5c542", "#2fbf6b", "#ffffff", "#ff3b4e", "#2fbf6b", "#f5c542"]
const BULB_COUNT = 28

/** One sag of the wire, repeated across the header as a background (see .gx-lights). */
export function HolidayLights() {
  return (
    <div className="gx-lights" aria-hidden="true">
      {Array.from({ length: BULB_COUNT }, (_, i) => (
        <span
          key={i}
          className="gx-bulb"
          style={{
            "--bulb": BULB_COLOURS[i % BULB_COLOURS.length],
            "--delay": `${(i * 0.37) % 2.4}s`,
            "--drop": `${i % 2 ? 9 : 4}px`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  )
}

/** Fixed, hand-placed flakes (no randomness, so every render is identical). */
const FLAKES = [
  { x: 12, size: 3, speed: 19, delay: 0, sway: 14 },
  { x: 38, size: 2, speed: 24, delay: -6, sway: 10 },
  { x: 64, size: 4, speed: 17, delay: -11, sway: 18 },
  { x: 22, size: 2, speed: 27, delay: -3, sway: 8 },
  { x: 80, size: 3, speed: 21, delay: -15, sway: 12 },
  { x: 50, size: 2, speed: 30, delay: -20, sway: 9 },
  { x: 6, size: 3, speed: 23, delay: -9, sway: 16 },
  { x: 72, size: 2, speed: 26, delay: -17, sway: 11 },
]

export function Snowfall() {
  return (
    <>
      {(["left", "right"] as const).map((side) => (
        <div key={side} className={`gx-snow gx-snow-${side}`} aria-hidden="true">
          {FLAKES.map((flake, i) => (
            <span
              key={i}
              className="gx-flake"
              style={{
                "--x": `${side === "left" ? flake.x : 100 - flake.x}%`,
                "--size": `${flake.size}px`,
                "--speed": `${flake.speed}s`,
                "--delay": `${flake.delay}s`,
                "--sway": `${flake.sway}px`,
              } as React.CSSProperties}
            />
          ))}
        </div>
      ))}
    </>
  )
}

/** Six little flakes that fly out of a heart and fade. Remount (change `key`) to replay. */
export function SnowBurst() {
  return (
    <span className="gx-snowburst" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <i key={i} style={{ "--angle": `${i * 60 - 90}deg` } as React.CSSProperties} />
      ))}
    </span>
  )
}
