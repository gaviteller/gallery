"use client"
/**
 * THE SAME TOP BAR, SIDEBAR AND PHONE BOTTOM BAR for pages that don't build their own RedesignShell
 * (Commissions, Dashboard, an artist's shop, orders, appeals, legal pages).
 * Used as those folders' layout.tsx. The page itself sits next to the frame, so the frame's styles don't touch it.
 * Sizes are under "Pages in the shared frame" in app/redesign/shell.css.
 */
import "@/app/redesign/feed.css"
import "@/app/redesign/shell.css"
import RedesignShell, { GallerySidebar } from "./RedesignShell"

export default function SiteFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <RedesignShell wrapperClass="gx-feed gx-frame"><GallerySidebar /></RedesignShell>
      {children}
    </>
  )
}
