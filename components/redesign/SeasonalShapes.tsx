/** Small hand-drawn shapes shared by the seasonal decorations. */

/** A five-petal flower centred on (x, y), for use inside an SVG. */
export function Blossom({ x, y, size, petals }: { x: number; y: number; size: number; petals: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 20})`}>
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="0" cy="-5.6" rx="4" ry="5" fill={petals} transform={`rotate(${angle})`} />
      ))}
      <circle r="2.8" fill="#ffd86b" />
    </g>
  )
}

export function Pumpkin() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20">
      <path d="M10 5Q9 2 12 1" fill="none" stroke="#6aa84f" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="10" cy="12" rx="9" ry="7.2" fill="#ff7b20" />
      <ellipse cx="10" cy="12" rx="4.6" ry="7.2" fill="#ff962d" />
      <path d="M5 11L8 11L6.5 8.6ZM12 11L15 11L13.5 8.6ZM5 13.5Q10 18.5 15 13.5L12.6 14.6L11.2 13.8L10 15L8.8 13.8L7.4 14.6Z" fill="#3a1430" />
    </svg>
  )
}

export function Bat() {
  return (
    <svg width="24" height="13" viewBox="0 0 24 13">
      <path d="M12 4L10.4 1.4L10 4.2Q5 0 0 3Q3.4 4.4 3.6 8Q6.4 6.4 8 9Q10.6 8.4 12 12.4Q13.4 8.4 16 9Q17.6 6.4 20.4 8Q20.6 4.4 24 3Q19 0 14 4.2L13.6 1.4Z" fill="#9a5be0" />
    </svg>
  )
}

export function Flower({ petals }: { petals: string }) {
  return <svg width="15" height="15" viewBox="-10 -10 20 20"><Blossom x={0} y={0} size={18} petals={petals} /></svg>
}

export function Leaf() {
  return <svg width="9" height="13" viewBox="0 0 9 13"><path d="M4.5 0Q10 6 4.5 13Q-1 6 4.5 0Z" fill="#5cc49c" /></svg>
}

export function Icicle({ length }: { length: number }) {
  return (
    <svg width="10" height={length} viewBox="0 0 9 20" preserveAspectRatio="none">
      <path d="M0 0H9Q6 3 5 20Q3.6 4 0 0Z" fill="#a9dcff" opacity=".85" />
      <path d="M3 1Q4.2 5 4.8 13" fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}
