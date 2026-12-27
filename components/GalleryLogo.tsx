import { useId, type SVGProps } from "react"

type GalleryLogoProps = SVGProps<SVGSVGElement> & {
  title?: string
  markOnly?: boolean
}

/** The older pages' logo. Its colours follow the current theme (--gx-* variables, see SiteTheme). */
export default function GalleryLogo({ title = "Gallery", markOnly = false, ...props }: GalleryLogoProps) {
  // Each logo on the page needs its own gradient/filter ids. With shared ids, a copy
  // inside a hidden header "owns" the gradient and the visible copy renders without its fill.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const logoGradientId = `galleryLogoGradient-${uid}`
  const tagGradientId = `galleryTagGradient-${uid}`
  const glowFilterId = `galleryLogoGlow-${uid}`
  return (
    <svg viewBox={markOnly ? "0 0 150 132" : "0 0 410 132"} role="img" aria-label={title} {...props}>
      <defs>
        <linearGradient id={logoGradientId} x1="22" y1="116" x2="164" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: "hsl(var(--gx-highlight-h, 191.8) var(--gx-highlight-s, 91.8%) 52.4%)" }} />
          <stop offset=".27" style={{ stopColor: "hsl(var(--gx-highlight-h, 218.1) var(--gx-highlight-s, 100.0%) 60.2%)" }} />
          <stop offset=".55" style={{ stopColor: "hsl(var(--gx-secondary-h, 258.2) var(--gx-secondary-s, 100.0%) 63.1%)" }} />
          <stop offset=".78" style={{ stopColor: "hsl(var(--gx-primary-h, 294.5) var(--gx-primary-s, 81.0%) 54.7%)" }} />
          <stop offset="1" style={{ stopColor: "hsl(var(--gx-primary-h, 324.5) var(--gx-primary-s, 100.0%) 58.2%)" }} />
        </linearGradient>
        <linearGradient id={tagGradientId} x1="180" y1="0" x2="390" y2="0" gradientUnits="userSpaceOnUse">
          <stop style={{ stopColor: "hsl(var(--gx-primary-h, 321.7) var(--gx-primary-s, 100.0%) 60.4%)" }} />
          <stop offset=".5" style={{ stopColor: "hsl(var(--gx-secondary-h, 266.1) var(--gx-secondary-s, 100.0%) 65.7%)" }} />
          <stop offset="1" style={{ stopColor: "hsl(var(--gx-highlight-h, 192.9) var(--gx-highlight-s, 90.5%) 54.5%)" }} />
        </linearGradient>
        <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="5" result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 .32  0 1 0 0 .05  0 0 1 0 .72  0 0 0 .55 0" />
          <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      <g className="gallery-logo-vector-paths" filter={`url(#${glowFilterId})`}>
        <path d="M145 29C132 11 111 3 83 5 43 8 17 34 13 69 9 103 34 126 70 128c29 2 53-9 70-29V67H78v23h34c-9 10-21 15-37 15-23 0-38-14-38-36 0-24 18-40 43-40 17 0 29 5 39 16z" fill={`url(#${logoGradientId})`} />
        <path d="M31 34C49 17 73 10 102 15" fill="none" style={{ stroke: "hsl(var(--gx-primary-h, 322.7) var(--gx-primary-s, 100.0%) 60.6%)" }} strokeWidth="14" strokeLinecap="round" opacity=".9" />
        <path d="M28 43C48 25 72 18 98 21" fill="none" style={{ stroke: "hsl(var(--gx-primary-h, 320.4) var(--gx-primary-s, 100.0%) 72.4%)" }} strokeWidth="3.2" strokeLinecap="round" opacity=".8" />
        <path d="M65 105c22 3 41-4 55-18" fill="none" style={{ stroke: "hsl(var(--gx-highlight-h, 191.8) var(--gx-highlight-s, 88.9%) 53.9%)" }} strokeWidth="4" strokeLinecap="round" opacity=".72" />
      </g>

      {!markOnly && <g className="gallery-logo-wordmark" fill="#f8f7fb">
        <text x="150" y="78" fontFamily="Montserrat, Arial, sans-serif" fontSize="42" fontWeight="300" letterSpacing="12">ALLERY</text>
        <rect x="151" y="106" width="14" height="1.5" rx=".75" style={{ fill: "hsl(var(--gx-primary-h, 321.7) var(--gx-primary-s, 100.0%) 60.4%)" }} />
        <text x="174" y="110" fontFamily="Montserrat, Arial, sans-serif" fontSize="8.5" fontWeight="700" letterSpacing="3" fill={`url(#${tagGradientId})`}>ANYONE CAN BE AN ARTIST</text>
        <rect x="385" y="106" width="15" height="1.5" rx=".75" style={{ fill: "hsl(var(--gx-highlight-h, 191.3) var(--gx-highlight-s, 86.6%) 53.1%)" }} />
      </g>}
    </svg>
  )
}
