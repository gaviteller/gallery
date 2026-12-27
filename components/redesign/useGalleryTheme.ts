"use client"
/**
 * Which seasonal theme to show right now, after the person's Settings → Appearance choice.
 *
 * - Signed out (or still loading): follow the seasons with decorations, the default.
 * - The first render always uses the normal Gallery look; the real date is only read in
 *   the browser, so the server-built page and the browser agree (no hydration mismatch).
 * - Re-checks the date every hour, so a tab left open rolls over to the next season.
 */
import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { trpc } from "@/components/providers"
import {
  DEFAULT_THEME,
  DEFAULT_THEME_PREFERENCE,
  resolveTheme,
  type Decorations,
  type PaintTheme,
  type ThemeId,
  type ThemePreference,
} from "./galleryThemes"

const HOUR = 60 * 60 * 1000

export function useThemePreference(): ThemePreference {
  const { status } = useSession()
  const { data } = trpc.user.appearance.useQuery(undefined, { enabled: status === "authenticated", staleTime: Infinity })
  if (!data) return DEFAULT_THEME_PREFERENCE
  return {
    mode: data.themeMode === "fixed" || data.themeMode === "off" ? data.themeMode : "seasons",
    fixedTheme: (data.themeFixed as ThemeId | null) ?? null,
    decorations: data.themeDecorations,
  }
}

/** The current theme, and its decorations unless the person switched them off. */
export function useGalleryTheme(): { theme: PaintTheme; decorations?: Decorations } {
  const preference = useThemePreference()
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), HOUR)
    return () => clearInterval(timer)
  }, [])

  const theme = now ? resolveTheme(preference, now) : DEFAULT_THEME
  return { theme, decorations: preference.decorations ? theme.decorations : undefined }
}
