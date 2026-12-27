"use client"

import { themeAccentVars } from "./galleryThemes"
import { useGalleryTheme } from "./useGalleryTheme"

/**
 * Puts the current theme's colours on the whole site, so older pages, shared menus and
 * pop-ups follow Settings → Appearance too. The colours that use them are the
 * "Theme colours" in app/globals.css. The normal Gallery look sets nothing.
 */
export default function SiteTheme() {
  const { theme } = useGalleryTheme()
  const variables = Object.entries(themeAccentVars(theme)).map(([name, value]) => `${name}:${value}`)
  return variables.length > 0 ? <style>{`:root{${variables.join(";")}}`}</style> : null
}
