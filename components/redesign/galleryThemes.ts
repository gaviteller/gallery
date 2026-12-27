/**
 * SEASONAL THEMES
 *
 * A theme changes three things on every redesigned page:
 *  1. `stops`       — the gradient painted into the logo and the paint drips under the header.
 *  2. `accents`     — the hue + saturation of the three accent colour families in the page CSS
 *                     (see scripts/theme-accent-css.mjs). Each colour keeps its own lightness,
 *                     so dark backgrounds and text stay readable. No `accents` = original colours.
 *  3. `decorations` — the style's own extra touches (lights, snow, petals…), drawn by
 *                     SeasonalDecorations.tsx, SeasonalHat.tsx and app/redesign/seasonal.css.
 *
 * Dates are yearly "MM-DD" windows, inclusive; a window may wrap the new year ("12-26" → "01-05").
 * People can override all of this in Settings → Appearance (see ThemePreference below).
 */

export type ThemeId = "gallery" | "christmas" | "winter" | "halloween" | "spring"

/** Which set of decorations a style draws. The normal Gallery look has none. */
export type Decorations = Exclude<ThemeId, "gallery">

/** Hue (0–360) and saturation (0–100) for one accent family. */
type Accent = { h: number; s: number }

export type PaintTheme = {
  id: ThemeId
  name: string
  stops: string[]
  windows?: [start: string, end: string][]
  accents?: { primary: Accent; secondary: Accent; highlight: Accent }
  /** Replaces the pages' main button gradient (--gradient); without it the gradient follows `accents`. */
  buttonGradient?: string
  decorations?: Decorations
}

export const galleryThemes: PaintTheme[] = [
  {
    id: "gallery",
    name: "Gallery",
    stops: ["#ff2289", "#e52dc5", "#8727ed", "#2855ff", "#22e4ef", "#d92bd8", "#45efff"],
  },
  {
    id: "christmas",
    name: "Christmas",
    windows: [["12-10", "12-25"]],
    stops: ["#e8283c", "#ff5a4e", "#1f9d55", "#f5c542", "#c81d32", "#2fbf6b"],
    accents: { primary: { h: 354, s: 86 }, secondary: { h: 146, s: 58 }, highlight: { h: 44, s: 90 } },
    buttonGradient: "linear-gradient(110deg, #e8283c, #c41d33 60%, #a3162a)",
    decorations: "christmas",
  },
  {
    id: "winter",
    name: "Winter",
    windows: [["12-01", "12-09"], ["12-26", "01-05"]],
    stops: ["#4ae9eb", "#6577ff", "#d7edff", "#ac55ff"],
    accents: { primary: { h: 186, s: 80 }, secondary: { h: 232, s: 85 }, highlight: { h: 272, s: 85 } },
    decorations: "winter",
  },
  {
    id: "halloween",
    name: "Halloween",
    windows: [["10-25", "10-31"]],
    stops: ["#ff7b20", "#d34bfa", "#762ad4", "#ff962d"],
    accents: { primary: { h: 24, s: 95 }, secondary: { h: 272, s: 65 }, highlight: { h: 33, s: 100 } },
    decorations: "halloween",
  },
  {
    id: "spring",
    name: "Spring",
    windows: [["03-20", "04-10"]],
    stops: ["#fb75bc", "#b98cff", "#81e3c6", "#ffb5dd"],
    accents: { primary: { h: 328, s: 90 }, secondary: { h: 265, s: 90 }, highlight: { h: 162, s: 60 } },
    decorations: "spring",
  },
]

export const DEFAULT_THEME = galleryThemes[0]

/** What someone chose in Settings → Appearance. */
export type ThemePreference = {
  mode: "seasons" | "fixed" | "off"
  fixedTheme: ThemeId | null
  decorations: boolean
}

export const DEFAULT_THEME_PREFERENCE: ThemePreference = { mode: "seasons", fixedTheme: null, decorations: true }

const monthDay = (date: Date) =>
  `${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

function isInWindow(day: string, [start, end]: [string, string]) {
  return start <= end ? day >= start && day <= end : day >= start || day <= end
}

/** The theme the calendar picks for a date (Christmas wins over Winter on overlapping days). */
export function getSeasonalTheme(date = new Date()): PaintTheme {
  const day = monthDay(date)
  return galleryThemes.find((t) => t.windows?.some((w) => isInWindow(day, w))) ?? DEFAULT_THEME
}

/** Kept for older callers: the seasonal theme for today. */
export const getActiveTheme = getSeasonalTheme

/** The theme to show someone, after applying their Appearance choice. */
export function resolveTheme(pref: ThemePreference, date = new Date()): PaintTheme {
  if (pref.mode === "off") return DEFAULT_THEME
  if (pref.mode === "fixed") return galleryThemes.find((t) => t.id === pref.fixedTheme) ?? DEFAULT_THEME
  return getSeasonalTheme(date)
}

/** CSS variables that recolour the page's accent families (empty for the normal look). */
export function themeAccentVars(theme: PaintTheme): Record<string, string> {
  if (!theme.accents) return {}
  const vars: Record<string, string> = {}
  for (const [family, { h, s }] of Object.entries(theme.accents)) {
    vars[`--gx-${family}-h`] = String(h)
    vars[`--gx-${family}-s`] = `${s}%`
  }
  if (theme.buttonGradient) vars["--gradient"] = theme.buttonGradient
  return vars
}
