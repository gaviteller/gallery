"use client"
/**
 * Pressing Back returns you to the spot you had scrolled to. (The browser tries this itself,
 * but too early: the page's posts aren't on screen yet, so it ends up at the top.)
 */
import { useEffect } from "react"

const positions = new Map<string, number>()
let lastBackAt = 0
if (typeof window !== "undefined") window.addEventListener("popstate", () => { lastBackAt = Date.now() })

/** `ready`: true once the page has its content, so there is something to scroll to. */
export function useReturnToScroll(page: string, ready: boolean) {
  useEffect(() => {
    if (!ready) return
    const saved = positions.get(page)
    const cameBack = Date.now() - lastBackAt < 3000
    const frame = saved && cameBack ? requestAnimationFrame(() => window.scrollTo(0, saved)) : 0
    const remember = () => positions.set(page, window.scrollY)
    window.addEventListener("scroll", remember, { passive: true })
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", remember) }
  }, [page, ready])
}
