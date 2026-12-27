/**
 * THEME ACCENTS FOR THE REDESIGN CSS
 *
 * Seasonal themes (components/redesign/galleryThemes.ts) recolour every accent on the
 * page, not just the logo. The CSS in app/redesign/*.css and app/*.css hard-codes its accent
 * colours, so this script rewrites each accent colour into an HSL colour whose hue and
 * saturation come from CSS variables, while keeping its own lightness and transparency:
 *
 *   #f263bd            →  hsl(var(--gx-primary-h, 322.4) var(--gx-primary-s, 84.3%) 66.9%)
 *   rgba(242,99,189,.2) → hsl(var(--gx-primary-h, 322.4) var(--gx-primary-s, 84.3%) 66.9% / .2)
 *
 * With no theme set, the fallbacks are the original values, so the normal look is unchanged.
 * A theme sets --gx-primary-h/-s, --gx-secondary-h/-s and --gx-highlight-h/-s on the page.
 *
 * Accent families (by hue): primary = pinks/magentas, secondary = purples/violets,
 * highlight = blues/cyans. Dark panels, greys and text colours are left alone.
 *
 * Run after generating a design with scripts/scope-design-css.mjs:
 *   node scripts/theme-accent-css.mjs            → rewrites the files
 *   node scripts/theme-accent-css.mjs --dry-run  → only lists what would change
 * Running it twice is safe: already-converted colours are no longer hex/rgb.
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs"
import { basename, join } from "node:path"
import { fileURLToPath } from "node:url"

const CSS_DIRS = ["../app/", "../app/redesign/"].map((dir) => fileURLToPath(new URL(dir, import.meta.url)))
const dryRun = process.argv.includes("--dry-run")

/** Colours below this saturation, or outside this lightness range, are greys/panels/text — not accents. */
const MIN_SATURATION = 0.35
const LIGHTNESS_RANGE = [0.18, 0.93]
/** Lines with this comment are left exactly as written. */
const KEEP = "/* theme-keep */"

/** Which accent family a hue (0–360) belongs to, or null if it isn't one we theme. */
function familyOf(hue) {
  if (hue >= 350) return null // warning reds must stay red in every theme
  if (hue >= 290) return "primary" // pink / magenta / hot pink
  if (hue >= 245) return "secondary" // purple / violet
  if (hue >= 170) return "highlight" // blue / cyan
  return null // reds, oranges, greens, yellows: status colours, leave them
}

function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
  return { h: h * 60, s, l }
}

const round = (n) => Math.round(n * 10) / 10

/** Returns the themed replacement for one colour, or null to leave it unchanged. */
function themedColour(r, g, b, alpha) {
  const { h, s, l } = rgbToHsl(r, g, b)
  if (s < MIN_SATURATION || l < LIGHTNESS_RANGE[0] || l > LIGHTNESS_RANGE[1]) return null
  const family = familyOf(h)
  if (!family) return null
  const alphaPart = alpha === undefined ? "" : ` / ${alpha}`
  return `hsl(var(--gx-${family}-h, ${round(h)}) var(--gx-${family}-s, ${round(s * 100)}%) ${round(l * 100)}%${alphaPart})`
}

const HEX = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g
const RGB = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/g

function convert(css) {
  let changes = 0
  const out = css
    .split("\n").map((line) => (line.includes(KEEP) ? line : convertLine(line))).join("\n")
  return { out, changes }

  function convertLine(line) {
    return line
      .replace(HEX, (match, hex) => {
        const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex
        const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
        const alpha = full.length === 8 ? round(parseInt(full.slice(6, 8), 16) / 255 * 100) / 100 : undefined
        const themed = themedColour(r, g, b, alpha)
        if (themed) changes++
        return themed ?? match
      })
      .replace(RGB, (match, r, g, b, a) => {
        const themed = themedColour(+r, +g, +b, a)
        if (themed) changes++
        return themed ?? match
      })
  }
}

const cssFiles = CSS_DIRS.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith(".css")).map((f) => join(dir, f)))

for (const path of cssFiles) {
  const { out, changes } = convert(readFileSync(path, "utf8"))
  console.log(`${basename(path).padEnd(28)} ${changes} accent colour(s)`)
  if (!dryRun && changes) writeFileSync(path, out)
}
